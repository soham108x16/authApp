import mongoose from 'mongoose';

const userSchema = mongoose.Schema({
     name: { type: String, required: true },
      email: { type: String, required: true, unique: true, trim: true, lowercase: true },
       password: { type: String, required: true, minlength: 6 } ,

       verifyOtp: { type: String, default: null },
       verifyOtpExpiry: { type: Date, default: null } , 

       isAccountVerified: { type: Boolean, default: false },

       resetOtp: { type: String, default: '' },

       resetOtpExpiresAt: { type: Number, default: 0 },
});
       
const userModel = mongoose.models.user || mongoose.model('User' , userSchema);

export default userModel;


