import prisma from "@ecommerce/prisma";

export const fetchUserActivity = async (userId: string) => {
  const userActivity = await prisma.userAnalytics.findUnique({
    where: { userId },
    select: {
      actions: true,
    },
  });

  return Array.isArray(userActivity?.actions)
    ? userActivity.actions
    : [];
};