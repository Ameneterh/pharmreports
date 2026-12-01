import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { HiOutlineExclamationCircle } from "react-icons/hi";
import { MdOutlineDeleteSweep, MdFilterList } from "react-icons/md";
import { FaCheck, FaTimes } from "react-icons/fa";
import { useAuthStore } from "../store/authStore";
import { Search, Trash2, BadgeCheck, X, Check } from "lucide-react";
import { Input } from "./Input";
import { UserFiltersComponent } from "./DashFilterComponent";
import Spinner from "./Spinner";

export default function DashUsers() {
  const { user, updateUser, getAllUsers, isLoading } = useAuthStore();

  // sorting and filtering states
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(false);

  const [users, setUsers] = useState([]);
  const [showMore, setShowMore] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  const [userIdToDelete, setUserIdToDelete] = useState(null);
  const [userOnLeave, setUserOnLeave] = useState(null);
  const [userIdToUnDelete, setUserIdToUnDelete] = useState(null);

  const [selectedUser, setSelectedUser] = useState("");
  const [isDeleted, setIsDeleted] = useState(false);

  const [formData, setFormData] = useState({});
  const [leaveStartDate, setLeaveStartDate] = useState("");
  const [leaveDuration, setLeaveDuration] = useState(0);

  useEffect(() => {
    try {
      setLeaveStartDate(userOnLeave?.leaveStart?.slice(0, 10));
      setLeaveDuration(userOnLeave?.leaveDuration);
    } catch (error) {
      console.log(error);
    }
  }, [userOnLeave]);

  const getUsers = async () => {
    try {
      const { users } = await getAllUsers();

      if (user.isAdmin && user.role === "architect") {
        setUsers(users);
      }
      if (user.isAdmin && user.role !== "architect") {
        setUsers(users.filter((user) => !user.isDeleted));
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (!user) return;

    if (user.role === "architect" || user.isAdmin) {
      getUsers();
    }
  }, [user]);

  useEffect(() => {
    if (userIdToDelete) {
      handleDeleteUser();
    }
  }, [userIdToDelete]);

  const handleOpenModal = (userToUpdate) => {
    setSelectedUser(userToUpdate);
    setShowModal(true);
  };

  const handleOpenMakeAdminModal = (userToUpdate) => {
    setSelectedUser(userToUpdate);
    setShowAdminModal(true);
  };

  const handleShowMore = async () => {
    const startIndex = users.length;
    try {
      const res = await fetch(`/api/user/getusers?startIndex=${startIndex}`);
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => [...prev, ...data.users]);
        if (data.users.length < 10) {
          setShowMore(false);
        }
      }
    } catch (error) {
      console.log(error.message);
    }
  };

  const handleDeleteUser = async () => {
    try {
      await updateUser(userIdToDelete._id, {
        isDeleted: true,
        status: "deleted",
      });

      getUsers();

      toast.success("User deleted successfully!");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const selectedUsers = users
    .filter((user) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        user?.email?.toLowerCase().includes(search) ||
        user?.role?.toLowerCase().includes(search) ||
        user?.fullname?.toLowerCase().includes(search) ||
        user?.status?.toLowerCase().includes(search) ||
        new Date(user?.createdAt)
          .toLocaleDateString("en-GB")
          .toLowerCase()
          .includes(search);

      return matchesSearch;
    })
    .sort((a, b) => {
      let result = 0;

      switch (sortBy) {
        case "date":
          result = new Date(b.createdAt) - new Date(a.createdAt);
          break;

        case "user":
          result = a.fullname.localeCompare(b.fullname);
          break;

        case "status":
          result = a.status.localeCompare(b.status);
          break;

        case "role":
          result = a.role?.localeCompare(b.role);
          break;

        default:
          break;
      }

      return sortOrder === "asc" ? result : -result;
    });

  const handleUpdateUserStatus = async (e) => {
    e.preventDefault();

    if (Object.keys(formData).length === 0) {
      setUpdateUserError("No changes made!");
      return;
    }

    try {
      const changedFields = {};

      if (formData.status !== selectedUser.status)
        changedFields.status = formData.status;

      if (formData.isDeleted !== selectedUser.isDeleted)
        changedFields.isDeleted = formData.isDeleted;

      await updateUser(selectedUser._id, changedFields);
      setShowModal(false);
      getUsers();
      toast.success("User status updated successfully!");
    } catch (error) {
      toast.error(error.message);
      // setUpdateUserError(data.message);
    }
  };

  const handleApproveLeave = async (e) => {
    e.preventDefault();

    console.log(leaveStartDate, leaveDuration);

    try {
      await updateUser(userOnLeave._id, {
        isOnLeave: leaveDuration > 0,
        leaveDuration,
        leaveStart: leaveDuration > 0 ? leaveStartDate : null,
      });

      setUserOnLeave(false);
      getUsers();

      toast.success("User leave approved!");
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (isLoading) return <Spinner />;

  return (
    <div className="max-h-svh w-full table-auto overflow-x-scroll md:mt-4 md:mx-auto p-3 scrollbar scrollbar-track-slate-100 scrollbar-thumb-slate-300 dark:scrollbar-track-slate-700 dark:scrollbar-thumb-slate-500 flex gap-5 mt-8 sm:mt-0">
      {showFilters && (
        <UserFiltersComponent
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          filters={filters}
          setFilters={setFilters}
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          user={user}
        />
      )}
      <div className="flex flex-col gap-5 w-full">
        <h1 className="text-xl font-extrabold">List of Users:</h1>
        <div className="flex gap-5 items-center">
          {!showFilters && (
            <div
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-1 cursor-pointer"
            >
              <p className="text-primary">Filters</p>
              <MdFilterList className="w-5 h-5" />
            </div>
          )}

          {/* search bar */}
          <div className="w-full max-w-96">
            <Input
              icon={Search}
              type="text"
              placeholder="Search User, Affiliation, Phone, Email, Status, Role ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        {selectedUsers.length > 0 ? (
          <table className="border-collapse border-none leading-tight w-full">
            <thead className="bg-gray-400">
              <tr className="border-b-black border-b-2 text-sm">
                <th className="px-4 py-1 text-left">S/N</th>
                <th className="px-4 py-1 text-left">Username</th>
                <th className="px-4 py-1 text-left">Name of User</th>
                {user.role === "architect" && (
                  <th className="px-4 py-1 text-left">Created By</th>
                )}
                <th className="px-4 py-1 text-left">User Phone</th>
                <th className="px-4 py-1 text-left">Rank</th>
                <th className="px-4 py-1 text-left">isAdmin</th>
                <th className="px-4 py-1 text-left">Actions</th>
                {user?.isAdmin && (
                  <th className="px-4 py-1 text-left">Leave</th>
                )}
              </tr>
            </thead>
            <tbody className="">
              {selectedUsers.map((pickedUser, index) => (
                <tr
                  key={index}
                  className={`${pickedUser.isDeleted ? "bg-red-200 text-red-700 font-semibold" : ""}`}
                >
                  <td className="px-4 py-1 text-sm text-nowrap">{index + 1}</td>
                  <td className="px-4 py-1 text-sm text-nowrap">
                    {pickedUser.username}
                  </td>
                  <td className="flex items-center gap-2 px-4 py-1 text-sm text-nowrap">
                    {pickedUser?.fullname}
                    {pickedUser.isOnLeave && (
                      <span className="flex items-center gap-1 bg-black text-white px-1 rounded">
                        <BadgeCheck
                          size={16}
                          className="text-blue-200 font-extrabold"
                          title="User Deleted!"
                        />
                        Leave
                      </span>
                    )}
                  </td>
                  {user.role === "architect" && (
                    <td className="px-4 py-1 text-sm text-nowrap">
                      {pickedUser?.createdBy?.fullname}
                    </td>
                  )}
                  <td className="px-4 py-1 text-sm text-nowrap">
                    {pickedUser.phoneNumber}
                  </td>
                  <td className="px-4 py-1 text-sm text-nowrap capitalize">
                    {pickedUser.rank}
                  </td>
                  <td className="px-4 py-1 text-sm text-nowrap capitalize">
                    <div className="flex items-center gap-1">
                      {pickedUser.isAdmin === true ? (
                        <Check size={16} className="font-bold text-green-800" />
                      ) : (
                        <X size={16} className="font-bold text-red-800" />
                      )}
                      <input
                        type="checkbox"
                        checked={pickedUser.isAdmin}
                        onChange={async () => {
                          await updateUser(pickedUser._id, {
                            isAdmin: !pickedUser.isAdmin,
                          });

                          getUsers();
                          toast.success("Admin Status Updated Successfully!");
                        }}
                      />
                    </div>
                  </td>
                  <td className="flex items-center gap-2 px-4 py-1 text-sm text-nowrap">
                    <span
                      className={`capitalize cursor-pointer ${pickedUser.status === "active" ? "text-green-800" : pickedUser.status === "suspended" ? "text-orange-600" : "text-red-600"}`}
                      onClick={() => handleOpenModal(pickedUser)}
                    >
                      {pickedUser.status}
                    </span>

                    {!pickedUser.isDeleted && (
                      <button
                        onClick={() => {
                          setUserIdToDelete(pickedUser);
                        }}
                      >
                        <Trash2
                          className={`text-red-600 size-4 transition-all duration-300 hover:scale-125"}`}
                        />
                      </button>
                    )}
                  </td>
                  {user?.isAdmin && (
                    <td>
                      <button
                        onClick={() => setUserOnLeave(pickedUser)}
                        className={`text-sm ${pickedUser?.isOnLeave ? "text-red-700" : "text-blue-800"}`}
                      >
                        {pickedUser?.isOnLeave ? "Return" : "Approve"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No users found.</p>
        )}
      </div>

      {/* modal to update user status */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg w-96">
            <div className="flex flex-col p-2 rounded border text-sm">
              <div className="flex flex-col pb-2 border-b-2">
                <p className="capitalize font-bold text-lg text-center text-red-500">
                  Update User Status
                </p>
              </div>

              {/*  */}
              <div className="flex mt-3 rounded">
                <form
                  onSubmit={handleUpdateUserStatus}
                  className="w-full flex flex-col gap-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative px-2 py-1 h-[34px] border border-gray-950 rounded w-full mt-2">
                      <p className="bg-white text-xs font-semibold absolute left-2 -top-2 px-1 text-nowrap">
                        Current User Status:
                      </p>
                      <p className="capitalize mt-1 w-full text-center text-green-900">
                        {selectedUser.status}
                      </p>
                    </div>

                    <div className="flex flex-col w-full relative mt-2">
                      <label
                        htmlFor="validity"
                        className="text-xs font-semibold absolute -top-2 left-2 bg-white px-1"
                      >
                        Choose New Status
                      </label>
                      <select
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value })
                        }
                        // onChange={(e) => setStatus(e.target.value)}
                        className="w-full pl-3 pr-3 py-[6px] bg-white rounded-lg border border-gray-700 focus:border-green-500 focus:ring-2 focus:ring-green-500 text-green-800 placeholder-green-800 transition duration-200"
                      >
                        <option value="">Choose ...</option>
                        <option
                          value="active"
                          disabled={selectedUser.status === "active"}
                        >
                          Activate User
                        </option>
                        <option
                          value="suspended"
                          disabled={selectedUser.status === "suspended"}
                        >
                          Suspend User
                        </option>
                        <option
                          value="banned"
                          disabled={selectedUser.status === "banned"}
                        >
                          Blacklist User
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4">
                    <button
                      className="bg-red-700 text-white px-4 rounded py-1 text-xs hover:scale-105 transition-all duration-300 hover:bg-red-800"
                      onClick={() => setShowModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-blue-700 text-white px-4 rounded py-1 text-xs hover:scale-105 transition-all duration-300 hover:bg-blue-800"
                    >
                      Okay
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* modal to approve leave */}
      {userOnLeave && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-2">
          <div className="bg-white p-3 rounded shadow-lg w-96 relative">
            <div className="flex flex-col p-2 rounded border text-sm">
              <div className="flex flex-col pb-2 border-b-2">
                <p className="capitalize font-bold text-lg text-center text-blue-600">
                  Leave Approval
                </p>
                <p className="w-full flex items-center justify-center gap-1 text-xs">
                  for <span className="font-bold">{userOnLeave?.fullname}</span>
                </p>
              </div>

              {/* leave status */}
              <p
                className={`absolute top-1 right-1 capitalize rounded-[3px] px-1 py-1 ${userOnLeave?.isOnLeave ? "text-white bg-green-950" : "text-white bg-red-900"}`}
              >
                {userOnLeave?.isOnLeave ? "On Leave" : "Not On Leave"}
              </p>

              {/*  */}
              <div className="flex mt-3 rounded">
                <form
                  onSubmit={handleApproveLeave}
                  className="w-full flex flex-col gap-2"
                >
                  <div className="flex items-center flex-col md:flex-row gap-3">
                    {/* leave start date */}
                    <div className="flex flex-col w-full relative mt-2">
                      <label
                        htmlFor="validity"
                        className="text-xs font-semibold absolute -top-2 left-2 bg-white px-1"
                      >
                        Leave Start Date
                      </label>
                      <input
                        type="date"
                        defaultValue={leaveStartDate}
                        onChange={(e) => setLeaveStartDate(e.target.value)}
                        className="w-full pl-3 pr-3 py-[6px] bg-white rounded-md border border-gray-700 focus:outline-none text-green-800 placeholder-green-800 transition duration-200"
                      />
                    </div>

                    {/* leave duration */}
                    <div className="flex flex-col w-full relative mt-2">
                      <label
                        htmlFor="validity"
                        className="text-xs font-semibold absolute -top-2 left-2 bg-white px-1"
                      >
                        Leave Duration (days)
                      </label>
                      <input
                        type="number"
                        defaultValue={leaveDuration}
                        onChange={(e) => setLeaveDuration(e.target.value)}
                        className="w-full pl-3 pr-3 py-[6px] bg-white rounded-md border border-gray-700 focus:outline-none text-green-800 placeholder-green-800 transition duration-200"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4">
                    <button
                      className="bg-red-700 text-white px-4 rounded py-2 text-xs hover:scale-105 transition-all duration-300 hover:bg-red-800"
                      onClick={() => setUserOnLeave(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-blue-700 text-white px-4 rounded py-2 text-xs hover:scale-105 transition-all duration-300 hover:bg-blue-800"
                    >
                      Approve
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
