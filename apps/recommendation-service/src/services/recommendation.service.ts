import * as tf from "@tensorflow/tfjs";
import { fetchUserActivity } from "./fetchUserActivity";

export type UserActionType =
  | "product_view"
  | "add_to_cart"
  | "add_to_wishlist"
  | "purchase";

export interface UserAction {
  productId: string;
  actionType: UserActionType;
}

export interface Recommendation {
  productId: string;
  score: number;
}

const ACTION_WEIGHTS: Record<UserActionType, number> = {
  product_view: 0.1,
  add_to_wishlist: 0.5,
  add_to_cart: 0.7,
  purchase: 1,
};

export const fetchActivity = async (
  userId: string,
): Promise<UserAction[]> => {
  const actions = await fetchUserActivity(userId);

  return actions.flatMap((item): UserAction[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return [];
    }

    const record = item as Record<string, unknown>;

    if (
      typeof record.productId !== "string" ||
      !/^[a-f\d]{24}$/i.test(record.productId)
    ) {
      return [];
    }

    const actionType = record.actionType ?? record.action;

    if (
      typeof actionType !== "string" ||
      !Object.prototype.hasOwnProperty.call(
        ACTION_WEIGHTS,
        actionType,
      )
    ) {
      return [];
    }

    return [
      {
        productId: record.productId,
        actionType: actionType as UserActionType,
      },
    ];
  });
};

export const recommendProducts = async (
  userId: string,
): Promise<string[]> => {
  const actions = await fetchActivity(userId);

  if (!actions.length) return [];

  const productIds = [
    ...new Set(actions.map((action) => action.productId)),
  ];

  const productMap = new Map(
    productIds.map((id, index) => [id, index]),
  );

  const tensors: tf.Tensor[] = [];

  const userInput = tf.input({
    shape: [1],
    dtype: "int32",
    name: "userInput",
  });

  const productInput = tf.input({
    shape: [1],
    dtype: "int32",
    name: "productInput",
  });

  const userEmbedding = tf.layers
    .embedding({
      inputDim: 1,
      outputDim: 8,
    })
    .apply(userInput) as tf.SymbolicTensor;

  const productEmbedding = tf.layers
    .embedding({
      inputDim: productIds.length,
      outputDim: 8,
    })
    .apply(productInput) as tf.SymbolicTensor;

  const userVector = tf.layers
    .flatten()
    .apply(userEmbedding) as tf.SymbolicTensor;

  const productVector = tf.layers
    .flatten()
    .apply(productEmbedding) as tf.SymbolicTensor;

  const merged = tf.layers
    .concatenate()
    .apply([
      userVector,
      productVector,
    ]) as tf.SymbolicTensor;

  const output = tf.layers
    .dense({
      units: 1,
      activation: "sigmoid",
    })
    .apply(merged) as tf.SymbolicTensor;

  const model = tf.model({
    inputs: [userInput, productInput],
    outputs: output,
  });

  const optimizer = tf.train.adam();

  try {
    model.compile({
      optimizer,
      loss: "binaryCrossentropy",
    });

    const userTensor = tf.zeros(
      [actions.length, 1],
      "int32",
    );

    tensors.push(userTensor);

    const productTensor = tf.tensor2d(
      actions.map((action) => [
        productMap.get(action.productId) ?? 0,
      ]),
      [actions.length, 1],
      "int32",
    );

    tensors.push(productTensor);

    const labels = tf.tensor2d(
      actions.map((action) => [
        ACTION_WEIGHTS[action.actionType],
      ]),
      [actions.length, 1],
      "float32",
    );

    tensors.push(labels);

    await model.fit(
      [userTensor, productTensor],
      labels,
      {
        epochs: 5,
        batchSize: Math.min(32, actions.length),
        verbose: 0,
      },
    );

    const predictionUsers = tf.zeros(
      [productIds.length, 1],
      "int32",
    );

    tensors.push(predictionUsers);

    const predictionProducts = tf.tensor2d(
      productIds.map((_, index) => [index]),
      [productIds.length, 1],
      "int32",
    );

    tensors.push(predictionProducts);

    const prediction = model.predict([
      predictionUsers,
      predictionProducts,
    ]) as tf.Tensor;

    tensors.push(prediction);

    const scores = await prediction.data();

    const recommendations: Recommendation[] =
      productIds.map((productId, index) => ({
        productId,
        score: scores[index] ?? 0,
      }));

    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((item) => item.productId);
  } finally {
    tensors.forEach((tensor) => tensor.dispose());
    model.dispose();
    optimizer.dispose();
  }
};