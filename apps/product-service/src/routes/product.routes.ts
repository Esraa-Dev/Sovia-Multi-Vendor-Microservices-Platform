import express, { Router, RequestHandler } from "express";
import {
  createDiscountCodes,
  deleteDiscountCode,
  getCategories,
  getDiscountCodes,
  uploadProductImage,
  deleteProductImage,
  createProduct,
  getShopProducts,
  deleteProduct,
  restoreProduct,
  getAllProducts,
  getProductDetails,
  searchProducts,
  getFilteredProducts,
  getFilteredEvents,
  getFilteredShops,
  topShops,
  getAllEvents,
  getSellerDetails,
  getSellerProducts,
  getSellerEvents,
  checkIsFollowing,
  followShop,
  unfollowShop,
  trackShopVisit,
  getMyShopProfile,
  updateMyShopProfile,
  updateMyShopCover,
  updateMyShopAvatar,
  getMyShopContent,
  getMyShopStatistics,
} from "../controllers/product.controller";
import { isAuthenticated, isSeller } from "@ecommerce/middleware";

const router: Router = express.Router();

// Public routes remain accessible without an account. If an access_token
// is provided, verify it using the existing shared middleware.
const optionalUserAuth: RequestHandler = (req, res, next) => {
  if (!req.cookies?.access_token) return next();
  return isAuthenticated(req, res, next);
};

router.get("/get-categories", getCategories);
router.post("/create-discount-code", isAuthenticated, isSeller, createDiscountCodes);
router.get("/get-discount-codes", isAuthenticated, isSeller, getDiscountCodes);
router.delete("/delete-discount-code/:id", isAuthenticated, isSeller, deleteDiscountCode);
router.post("/upload-product-image", isAuthenticated, isSeller, uploadProductImage);
router.delete("/delete-product-image", isAuthenticated, isSeller, deleteProductImage);
router.post("/create-product", isAuthenticated, isSeller, createProduct);
router.get("/get-shop-products", isAuthenticated, isSeller, getShopProducts);
router.delete("/delete-product/:productId", isAuthenticated, isSeller, deleteProduct);
router.put("/restore-product/:productId", isAuthenticated, isSeller, restoreProduct);
router.get("/get-all-products", getAllProducts);
router.get("/get-all-events", getAllEvents);
router.get("/get-product/:slug", getProductDetails);
router.get("/get-filtered-products", getFilteredProducts);
router.get("/get-filtered-shops", getFilteredShops);
router.get("/get-filtered-offers", getFilteredEvents);
router.get("/search-products", searchProducts);
router.get("/top-shops", topShops);
router.get("/get-seller-details/:id", getSellerDetails);
router.get("/get-seller-product/:shopId", getSellerProducts);
router.get("/get-seller-events/:shopId", getSellerEvents);
router.get("/is-following/:shopId", optionalUserAuth, checkIsFollowing);
router.post("/follow-shop", isAuthenticated, followShop);
router.post("/unfollow-shop", isAuthenticated, unfollowShop);
router.post("/shop-visit", optionalUserAuth, trackShopVisit);

// Seller dashboard — authenticated and restricted to the seller's own shop.
router.get("/my-shop", isAuthenticated, isSeller, getMyShopProfile);
router.patch("/my-shop", isAuthenticated, isSeller, updateMyShopProfile);
router.patch("/my-shop/cover", isAuthenticated, isSeller, updateMyShopCover);
router.patch("/my-shop/avatar", isAuthenticated, isSeller, updateMyShopAvatar);
router.get("/my-shop/content", isAuthenticated, isSeller, getMyShopContent);
router.get("/my-shop/statistics", isAuthenticated, isSeller, getMyShopStatistics);

export default router;
