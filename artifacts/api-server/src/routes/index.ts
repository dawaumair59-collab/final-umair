import { Router, type IRouter } from "express";
import healthRouter       from "./health";
import authRouter         from "./auth";
import productsRouter     from "./products";
import ordersRouter       from "./orders";
import paymentRouter      from "./payment";
import uploadRouter       from "./upload";
import adminRouter        from "./admin";
import influencerRouter   from "./influencer";
import homepageRouter     from "./homepage";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth",               authRouter);
router.use("/products",           productsRouter);
router.use("/orders",             ordersRouter);
router.use("/payment",            paymentRouter);
router.use("/upload",             uploadRouter);
router.use("/admin",              adminRouter);
router.use("/influencer",         influencerRouter);
router.use("/homepage-settings",  homepageRouter);

export default router;
