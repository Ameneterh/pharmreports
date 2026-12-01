import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: [
        "architect",
        "admin",
        "observer",
        "pharmacist",
        "pharmtech",
        "staff",
      ],
      required: true,
    },

    fullname: {
      type: String,
      required: true,
      trim: true,
    },

    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
    },

    usernameLower: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },

    phoneNumber: {
      type: String,
      unique: true,
      trim: true,
      // sparse: true,
    },

    password: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
    },

    avatar: {
      type: String,
      default:
        "https://img.freepik.com/premium-vector/black-white-handshake-symbol-with-starburst-background_1294240-23568.jpg",
    },

    status: {
      type: String,
      enum: ["active", "deleted"],
      default: "active",
    },

    lastLogin: {
      type: Date,
      default: Date.now,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    isAdmin: {
      type: Boolean,
      default: false,
    },

    rank: {
      type: String,
      enum: [
        "Admin Officer",
        "Pharmacy Technician",
        "Senior Pharm Tech",
        "Intern Pharmacist",
        "Pharmacist 1",
        "Senior Pharmacist",
        "Principal Pharmacist",
        "Chief Pharmacist",
        "Asst Director",
        "Dep Director",
        "Director",
        "Observer",
      ],
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      sparse: true,
    },

    // leave information
    isOnLeave: {
      type: Boolean,
      default: false,
    },

    leaveStart: {
      type: Date,
      default: null,
    },

    leaveDuration: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
