import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import userModel from '../models/userModel.js';
import transporter from '../nodemailer.js';
import dotenv from 'dotenv';
dotenv.config();
           
export const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Please provide name, email, and password." });
  }
   
  try {
    const userExists = await userModel.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: "User already exists with this email." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new userModel({ name, email, password: hashedPassword });
    await newUser.save();

    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
     console.log("Cookie set with token for user:", newUser.email);
    // ✅ Send welcome email safely
    if (newUser.email) {
      const mailOptions = {
        from: "soham108x16@gmail.com",
        to: newUser.email,
        subject: "Welcome to Our Platform!",
        text: `Hello ${newUser.name},\n\nThank you for registering on our platform. We're excited to have you on board!\n\nBest regards,\nThe Team`,
      };
       console.log(mailOptions);
      await transporter.sendMail(mailOptions);
      console.log("✅ Email sent to:", newUser.email);
    }

    console.log("Registered Successfully");
    res.status(201).json({ success: true, message: "User registered successfully." });
  } catch (error) {
    console.error("Error during registration:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }
    try {
        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid email or password.' });
        }   
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid email or password.' });
        }
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.cookie('token', token, { httpOnly: true,
                secure: process.env.NODE_ENV === 'production' , 
                sameSite : process.env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7*24*60*60*1000  // 7 days 
        });
        if (user.email) {
      const mailOptions = {
        from: "soham108x16@gmail.com",
        to: user.email,
        subject: "Welcome to Our Platform!",
        text: `Hello ,\n\nThank you for LOGINING on our platform. We're excited to have you on board!\n\nBest regards,\nThe Team`,
      };
       console.log(mailOptions);
      await transporter.sendMail(mailOptions);
      console.log("✅ Login Email sent to:", user.email);
    }
            console.log("Logged In Successfully");
        res.status(200).json({ success: true, message: 'Logged in successfully.' });
        
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ success: false, message: error.message });
    }
}

export const logout = (req, res) => {
   try{
     res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
    });
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
   }catch(error){
    console.error('Error during logout:', error);
    res.status(500).json({ success: false, message: error.message });
   }
}

export const sendVerifyOtp = async (req, res) => {
   
   try{
    const {email} = req.body;
    const user = await userModel.findOne({ email });
    if(!user){
        return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if(user.isAccountVerified){
        return res.status(400).json({ success: false, message: 'Account is already verified.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.verifyOtp = otp;
    user.verifyOtpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes from now
    await user.save();

    const mailOptions = {
        from: "soham108x16@gmail.com",
        to: user.email,
        subject: "Your Account Verification OTP",
        text: `Hello ${user.name},\n\nYour OTP for account verification is: ${otp}\nThis OTP is valid for 10 minutes.\n\nBest regards,\nThe Team`,
      };
      
      await transporter.sendMail(mailOptions);
      console.log("✅ Verify OTP Email sent to:", user.email);
       console.log("OTP saved in DB:", user.verifyOtp, "Expiry:", user.verifyOtpExpiry);
       
      return res.status(200).json({ success: true, message: 'Verification OTP sent to your email.' });

   }catch(error){
    console.error('Error during sending verify otp:', error);
    res.status(500).json({ success: false, message: error.message });
   }
}

export const verifyEmail = async (req, res) => {
    const { email, otp } = req.body;

    try {
        const user = await userModel.findOne({ email });
         console.log("OTP saved in DB:", user.verifyOtp, "Expiry:", user.verifyOtpExpiry);
       
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        if (user.isAccountVerified) {
            return res.status(400).json({ success: false, message: 'Account is already verified.' });
        }
       
        if (!user.verifyOtp || !user.verifyOtpExpiry) {
      return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
    }

    // ✅ Compare OTP safely
    if (String(user.verifyOtp) !== String(otp)) {
      return res.status(400).json({ success: false, message: 'Invalid OTP.' });
    }

    // ✅ Check expiry
    if (new Date() > new Date(user.verifyOtpExpiry)) {
      return res.status(400).json({ success: false, message: 'OTP has expired.' });
    }

        user.isAccountVerified = true;
        user.verifyOtp = null;
        user.verifyOtpExpiry = null;
        await user.save();
        console.log("OTP saved in DB:", user.verifyOtp, "Expiry:", user.verifyOtpExpiry);


         const mailOptions = {
        from: "soham108x16@gmail.com",
        to: user.email,
        subject: "Your Account Verification OTP",
        text: `Hello ${user.name},\n\nYour email is Verifed .\n\nBest regards,\nThe Team`,
      };
      
      await transporter.sendMail(mailOptions);
      console.log("✅ Verify OTP Email sent to:", user.email);

        res.status(200).json({ success: true, message: 'Email verified successfully.' });
    } catch (error) {
        console.error('Error during email verification:', error);
        res.status(500).json({ success: false, message: error.message });
    }
}
