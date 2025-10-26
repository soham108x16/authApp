import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from "dotenv";
import connectDB from './config/mongodb.js';
import authRouter from './routes/authRoutes.js';
import transporter from "./nodemailer.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;
connectDB();

app.use(express.json());
app.use(cookieParser());
app.use(cors({credentials: true, origin: 'http://localhost:3000'}));

//API EndPoints
app.get('/', (req, res) => {
    res.send('Hello from Express server!');
});
app.use('/api/auth' , authRouter );

app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT}`);
});