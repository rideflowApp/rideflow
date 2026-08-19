import mongoose from "mongoose";
import bcryptjs from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },

    phone: {
      type: String,
      required: true,
      unique: true
    },

    city: {
      type: String,
      default: "Yaounde"
    },

    language: {
      type: String,
      enum: ["English", "French", "Pidgin"],
      default: "English"
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["passenger", "driver", "admin"],
      default: "passenger"
    },

    profilePicture: {
      type: String,
      default: null
    },

    isActive: {
      type: Boolean,
      default: true
    },

    isVerified: {
      type: Boolean,
      default: false
    },

    averageRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5
    },

    totalRatings: {
      type: Number,
      default: 0
    },

    wallet: {
      balance: {
        type: Number,
        default: 0
      },
      transactions: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Transaction"
        }
      ]
    }
  },
  {
    timestamps: true
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcryptjs.hash(this.password, 10);
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (password) {
  return await bcryptjs.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
