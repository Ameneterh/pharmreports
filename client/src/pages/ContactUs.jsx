import { Link, useNavigate } from "react-router-dom";
import MainLayout from "../layout/MainLayout";
import { motion } from "framer-motion";
import {
  FaFacebook,
  FaLinkedin,
  FaTwitter,
  FaUserInjured,
} from "react-icons/fa";
import { LuPhoneCall } from "react-icons/lu";
import {
  MdOutlineMarkEmailRead,
  MdOutlineDriveFileRenameOutline,
  MdOutlinePhoneInTalk,
  MdOutlineMessage,
  MdWhatsapp,
} from "react-icons/md";
import { useState } from "react";
import { useContactStore } from "../store/contactStore";
import { useAuthStore } from "../store/authStore";

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i = 1) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.15,
      duration: 0.6,
      ease: "easeOut",
    },
  }),
};

export default function ContactUs() {
  const navigate = useNavigate();
  const { sendMessage } = useContactStore();
  const { user } = useAuthStore();

  const [name, setName] = useState(user?.fullname || "");
  const [phone, setPhone] = useState(user?.phoneNumber || "");
  const [text, setText] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await sendMessage({
        sender_name: name.toLowerCase(),
        sender_phone: phone,
        text,
      });

      navigate("/");
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <MainLayout>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.5 }}
        className="pt-10 sm:pt-20 max-w-6xl min-h-screen w-full mx-auto mt-10 p-4 bg-opacity-80 text-blue-950 mb-10"
      >
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="flex-1 w-full"
        >
          <h1 className="text-xl md:text-3xl font-bold border-l-[6px] border-l-orange-600 pl-3 mb-6 md:leading-[20px]">
            Contact the <br />
            <span className="md:text-5xl">Dev Team</span>
          </h1>
        </motion.div>

        <motion.div
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 w-full bg-white rounded-lg overflow-hidden"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full bg-white text-black rounded-md lg:rounded-lg p-2 lg:p-4 flex flex-col"
          >
            <p className="text-lg lg:text-2xl text-center font-bold mb-4">
              Send us a direct message
            </p>

            <div className="flex flex-col gap-5 lg:gap-6">
              {/* full name */}
              <div className="relative rounded-md border border-black">
                <label className="absolute font-semibold -top-3 bg-white px-1 left-1 text-xs text-gray-800">
                  Your Full Name:
                </label>
                <input
                  type="text"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full outline-none border-none focus:outline-none focus:border-none rounded-md p-2 bg-white"
                />
                <MdOutlineDriveFileRenameOutline
                  size={18}
                  className="absolute right-2 top-3"
                />
              </div>

              {/* phone number */}
              <div className="relative rounded-md border border-black">
                <label className="absolute font-semibold -top-3 bg-white px-1 left-1 text-xs text-gray-800">
                  Your Phone Number:
                </label>
                <input
                  type="text"
                  name="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full outline-none border-none focus:outline-none focus:border-none rounded-md p-2 bg-white"
                />
                <MdOutlinePhoneInTalk
                  size={18}
                  className="absolute right-2 top-3"
                />
              </div>

              {/* message */}
              <div className="relative rounded-md border border-black">
                <label className="absolute font-semibold -top-3 bg-white px-1 left-1 text-xs text-gray-800">
                  Your message to us:
                </label>
                <textarea
                  type="text"
                  name="message"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                  className="w-full outline-none border-none focus:outline-none focus:border-none rounded-md p-2 bg-white"
                />
                <MdOutlineMessage
                  size={18}
                  className="absolute right-2 top-3"
                />
              </div>
            </div>

            <motion.button
              className="mx-auto mt-5 py-2 px-4 bg-gradient-to-r from-green-800 to-emerald-900 rounded-lg hover:from-green-600 hover:to-emerald-700 text-white focus:outline-none focus:ring-1 focus:ring-green-500 focus:ring-offset-1 focus:ring-offset-gray-900 transition duration-200 cursor-pointer flex items-center justify-center"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
            >
              Submit Message
            </motion.button>
          </form>

          <div className="flex flex-col p-4 bg-gray-100 text-center items-center justify-center">
            <p className="text-2xl font-bold">Contact Lead Architect</p>
            <div className="flex flex-col w-full mt-4 gap-2 items-center">
              <div className="flex items-center justify-center gap-1 text-lg text-white hover:gap-2 underline-offset-2 w-full max-w-72 bg-blue-600 py-1 rounded-md hover:scale-105 transition-all duration-300">
                <MdOutlineMarkEmailRead size={20} className="" />
                <a href="mailto:ameneterh@gmail.com">ameneterh@gmail.com</a>
              </div>
              <div className="flex items-center justify-center gap-1 text-lg text-white hover:gap-2 underline-offset-2 w-full max-w-72 bg-green-600 py-1 rounded-md hover:scale-105 transition-all duration-300">
                <MdWhatsapp size={20} className="" />
                <a href="https://wa.me/2348154230654" target="_blank">
                  +2348154230654
                </a>
              </div>
              <div className="flex items-center justify-center gap-1 text-lg text-white hover:gap-2 underline-offset-2 w-full max-w-72 bg-slate-600 py-1 rounded-md hover:scale-105 transition-all duration-300">
                <LuPhoneCall size={20} className="" />
                <a href="https://wa.me/2348154230654" target="_blank">
                  +2348154230654
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </MainLayout>
  );
}
