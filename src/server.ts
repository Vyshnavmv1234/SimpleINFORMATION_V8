
import "dotenv/config";

import express from "express";
import cors from "cors";

import explainRoutes from "./routes/explain.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/explain", explainRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
