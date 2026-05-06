import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { protect } from "../middlewares/auth";

const router = Router();

function signToken(id: string, role: string): string {
  const secret = process.env["JWT_SECRET"]!;
  return jwt.sign({ id, role }, secret, { expiresIn: "7d" });
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone } = req.body as {
      name: string;
      email: string;
      password: string;
      phone?: string;
    };

    if (!name || !email || !password) {
      res.status(400).json({ message: "Name, email and password are required." });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }

    const user = await User.create({ name, email, password, phone });
    const token = signToken(String(user._id), user.role);

    res.status(201).json({ token, user });
  } catch (err) {
    req.log.error({ err }, "Register error");
    res.status(500).json({ message: "Registration failed. Please try again." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required." });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    const match = await user.comparePassword(password);
    if (!match) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    const token = signToken(String(user._id), user.role);
    res.json({ token, user });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ message: "Login failed. Please try again." });
  }
});

router.get("/me", protect, async (req, res) => {
  res.json(req.user);
});

export default router;
