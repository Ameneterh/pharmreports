import User from "../models/user.model.js";
import Report from "../models/report.model.js";
import { getDeadline, isSubmissionAllowed } from "../utils/reportDeadline.js";
import dayjs from "../utils/dayjs.js";
import { generateExcel } from "../utils/generateExcel.js";
import { generateWord } from "../utils/generateWord.js";

// reuseable filter function
const isMeaningfulValue = (value) => {
  if (!value) return false;

  const normalized = value.toString().trim().toLowerCase();

  const invalidPatterns = [
    "nil",
    "nol",
    "non",
    "none",
    "n/a",
    "no ",
    "request",
    "not applicable",
    "nill",
    "no intervention",
    "no interventions",
    "na",
    "nothing",
    "no observation",
    "no observations",
  ];

  return !invalidPatterns.some((pattern) => normalized.includes(pattern));
};

export const sendReport = async (req, res) => {
  try {
    const {
      workStation,
      dutyType,
      timeOfDuty,
      reportStartDate,
      reportEndDate,
      dutyDateTime,
      dutiesDone,
      challenges,
      observations,
      interventions,
      outOfStock,
      remarks,
      reporter,
    } = req.body;

    // Validate required fields
    if (
      !workStation ||
      !dutyType ||
      !timeOfDuty ||
      !dutyDateTime ||
      !dutiesDone ||
      !challenges ||
      !observations ||
      !interventions ||
      !outOfStock
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing!",
      });
    }

    // Prevent a user from submitting more than one report within a rolling 24-hour period.
    const recent = dayjs().tz("Africa/Lagos");
    const curePeriod = recent.subtract(4, "hours").toDate();

    // Use the authenticated user's ID rather than trusting the reporter value supplied by the client.
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const recentReport = await Report.findOne({
      reporter: userId,
      createdAt: { $gte: curePeriod },
    });

    if (recentReport) {
      const nextSubmissionTime = dayjs(recentReport.createdAt)
        .add(4, "hours")
        .tz("Africa/Lagos")
        .format("DD/MM/YYYY [at] hh:mm A");

      return res.status(429).json({
        success: false,
        message: `You recently submitted a report. Please try again after ${nextSubmissionTime}.`,
      });
    }

    // Map your fields to deadline logic
    const reportDate = dutyDateTime;
    const shift = timeOfDuty;

    // Generate deadline
    const deadline = getDeadline(reportDate, shift);

    // OPTIONAL: Block late submissions at creation time
    const now = dayjs().tz("Africa/Lagos");

    if (now.isAfter(deadline)) {
      // Allow admin override
      if (!req.user?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Submission window has closed for this report.",
        });
      }
    }

    // Get week start (your existing logic)
    const today = new Date();
    const day = today.getDay();

    const startOfCycle = new Date(today);
    startOfCycle.setDate(today.getDate() - day);
    startOfCycle.setHours(0, 0, 0, 0);

    // Create report
    const report = await Report.create({
      workStation,
      dutyType,
      timeOfDuty,
      reportStartDate,
      reportEndDate,
      dutyDateTime,
      dutiesDone,
      challenges,
      observations,
      interventions,
      outOfStock,
      remarks,
      reporter,
      reportingWeekStart: startOfCycle,

      // important
      submissionDeadline: deadline.toISOString(),

      // optional future features
      isManuallyOpened: false,
    });

    res.status(201).json({
      success: true,
      report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// export const sendReport = async (req, res) => {
//   try {
//     const {
//       workStation,
//       dutyType,
//       timeOfDuty,
//       dutyDateTime,
//       dutiesDone,
//       challenges,
//       observations,
//       interventions,
//       outOfStock,
//       remarks,
//       reporter,
//     } = req.body;

//     const deadline = getDeadline(reportDate, shift);

//     // Add validation for required fields
//     if (
//       !workStation ||
//       !dutyType ||
//       !timeOfDuty ||
//       !dutyDateTime ||
//       !dutiesDone ||
//       !challenges ||
//       !observations ||
//       !interventions ||
//       !outOfStock
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Required fields missing!",
//       });
//     }

//     // get week start
//     const now = new Date();
//     const day = now.getDay();
//     // Sunday = 0, Monday = 1 ... Saturday = 6
//     const startOfCycle = new Date(now);
//     // Move back to the previous Sunday
//     startOfCycle.setDate(now.getDate() - day);
//     startOfCycle.setHours(0, 0, 0, 0);

//     const report = await Report.create({
//       workStation,
//       dutyType,
//       timeOfDuty,
//       dutyDateTime,
//       dutiesDone,
//       challenges,
//       observations,
//       interventions,
//       outOfStock,
//       remarks,
//       reporter,
//       reportingWeekStart: startOfCycle,
//       submissionDeadline: deadline.toISOString(),
//     });

//     res.status(201).json({
//       success: true,
//       report: report,
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: error.message,
//     });
//   }
// };

export const sendComment = async (req, res) => {
  try {
    const { comment, reportId, commentBy } = req.body;

    // Add validation for required fields
    if (!comment || !reportId || !commentBy) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing!",
      });
    }

    const reportExists = await Report.findById(reportId);

    if (!reportExists) {
      return res.status(400).json({
        success: false,
        message: "Report not found!",
      });
    }

    const report = await Report.findByIdAndUpdate(
      reportId,
      { $push: { comments: { commentBy, comment } } },
      {
        new: true,
      },
    );

    res.status(201).json({
      success: true,
      report: report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// get all reports
export const getReports = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const now = new Date();

    // Determine start date
    let start = startDate ? new Date(startDate) : new Date(now);

    if (!startDate) {
      // Default to Sunday of current reporting week
      const day = now.getDay(); // Sunday = 0

      start.setDate(now.getDate() - day);
    }

    // Start from midnight
    start.setHours(0, 0, 0, 0);

    // Determine end date
    let end = endDate ? new Date(endDate) : new Date(now);

    // End of selected day
    end.setHours(23, 59, 59, 999);

    const reports = await Report.find({
      createdAt: {
        $gte: start,
        $lte: end,
      },
    })
      .populate("reporter")
      .populate("comments.commentBy")
      .sort({ createdAt: -1 });

    // Remove reports where reporter role didn't match
    const filteredReports = reports.filter((report) => report.reporter);

    const totalReports = await Report.countDocuments();

    // Reports by role
    const reportsByRole = await Report.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "reporter",
          foreignField: "_id",
          as: "reporter",
        },
      },
      {
        $unwind: "$reporter",
      },
      {
        $match: {
          "reporter.role": {
            $in: ["pharmacist", "pharmtech"],
          },
        },
      },
      {
        $group: {
          _id: "$reporter.role",
          count: {
            $sum: 1,
          },
        },
      },
    ]);

    const formattedReportsByRole = reportsByRole.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      message: "Reports fetched successfully",

      period: {
        start,
        end,
      },

      reports: filteredReports,

      totalReports,

      reportsByRole: formattedReportsByRole,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// export const getReports = async (req, res) => {
//   try {
//     // Get reports made by pharmacists and pharmtech
//     const reports = await Report.find({})
//       .populate({
//         path: "reporter",
//         match: {
//           role: { $in: ["pharmacist", "pharmtech"] },
//         },
//       })
//       .sort({ createdAt: -1 });

//     const totalReports = await Report.countDocuments();

//     // Remove reports where reporter did not match the role
//     const filteredReports = reports.filter((report) => report.reporter);

//     // get last month reports
//     const now = new Date();

//     const oneMonthAgo = new Date(
//       now.getFullYear(),
//       now.getMonth() - 1,
//       now.getDate(),
//     );

//     const lastMonthReports = await Report.countDocuments({
//       createdAt: { $gte: oneMonthAgo },
//     });

//     // get last week reports
//     const lastWeekReports = await Report.find({
//       createdAt: {
//         $gte: filteredReports.reportingWeekStart,
//         $lte: now,
//       },
//     })
//       .populate({
//         path: "reporter",
//         match: {
//           role: { $in: ["pharmacist", "pharmtech"] },
//         },
//       })
//       .sort({ createdAt: -1 });

//     console.log(filteredReports);

//     // const oneWeekAgo = new Date();
//     // oneWeekAgo.setDate(now.getDate() - 7);

//     // const lastWeekReports = await Report.countDocuments({
//     //   createdAt: {
//     //     $gte: oneWeekAgo,
//     //     $lte: now,
//     //   },
//     // });

//     // Count reports by role
//     const reportsByRole = await Report.aggregate([
//       {
//         $lookup: {
//           from: "users",
//           localField: "reporter",
//           foreignField: "_id",
//           as: "reporter",
//         },
//       },
//       {
//         $unwind: "$reporter",
//       },
//       {
//         $match: {
//           "reporter.role": {
//             $in: ["pharmacist", "pharmtech"],
//           },
//         },
//       },
//       {
//         $group: {
//           _id: "$reporter.role",
//           count: {
//             $sum: 1,
//           },
//         },
//       },
//     ]);

//     const formattedReportsByRole = reportsByRole.reduce((acc, item) => {
//       acc[item._id] = item.count;
//       return acc;
//     }, {});

//     res.status(200).json({
//       success: true,
//       message: "Reports fetched successfully",
//       reports: filteredReports,
//       totalReports,
//       lastWeekReports,
//       lastMonthReports,
//       reportsByRole: formattedReportsByRole,
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: error.message,
//     });
//   }
// };

// generate reports summary

export const getWeeklySummary1 = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const reports = await Report.find({
      createdAt: {
        $gte: new Date(start),
        $lte: new Date(end),
      },
    }).populate("reporter");

    const summary = {};

    reports.forEach((report) => {
      const id = report.reporter._id;

      if (!summary[id]) {
        summary[id] = {
          name: report.reporter.fullname,

          totalReports: 0,

          interventions: 0,
        };
      }

      summary[id].totalReports++;

      if (
        report.interventions &&
        !/^(nil|nill|none|n\/a|na|no|no intervention|no interventions|not applicable|-|0)$/i.test(
          report.interventions.trim(),
        ) &&
        report.interventions.toLowerCase() //.includes("interventions")
      ) {
        summary[id].interventions++;
      }
    });

    const formatted = Object.values(summary);

    const excel = await generateExcel(formatted, startDate, endDate);

    // const word = await generateWord(formatted);

    res.status(200).json({
      message: "Summary generated successfully!",

      data: formatted,

      files: {
        excel,

        // word,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// get leave duration, period, and active leave status
const getLeaveEndDate = (leaveStart, leaveDuration) => {
  const leaveEndDate = new Date(leaveStart);

  leaveEndDate.setDate(leaveEndDate.getDate() + Number(leaveDuration) - 1);

  leaveEndDate.setHours(23, 59, 59, 999);

  return leaveEndDate;
};

// New version of getWeeklySummary with improved logic and validation
export const getWeeklySummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // 1. Get all users who are expected to submit reports
    const users = await User.find({
      role: { $ne: "architect" },
      status: "active",
      rank: {
        $in: [
          "Pharmacy Technician",
          "Senior Pharm Tech",
          "Intern Pharmacist",
          "Pharmacist 1",
          "Senior Pharmacist",
          "Principal Pharmacist",
          "Chief Pharmacist",
          "Asst Director",
        ],
      },
    }).select("_id fullname role isOnLeave leaveDuration leaveStart");

    // const users = await User.find({
    //   role: { $ne: "architect" },
    //   status: { $ne: "deleted" },
    //   rank: {
    //     $in: [
    //       "Pharmacy Technician",
    //       "Senior Pharm Tech",
    //       "Intern Pharmacist",
    //       "Pharmacist 1",
    //       "Senior Pharmacist",
    //       "Principal Pharmacist",
    //       "Chief Pharmacist",
    //       "Asst Director",
    //     ],
    //   },
    //   status: "active",
    // }).select("_id fullname role");

    // get eligible users

    const eligibleUsers = users.filter((user) => {
      if (!user.isOnLeave || !user.leaveStart || !user.leaveDuration) {
        return true;
      }

      const leaveEndDate = getLeaveEndDate(user.leaveStart, user.leaveDuration);

      const leaveStartDate = new Date(user.leaveStart);

      // Exclude only when leave overlaps the reporting period
      const leaveOverlapsReportingPeriod =
        leaveStartDate <= end && leaveEndDate >= start;

      return !leaveOverlapsReportingPeriod;
    });

    // 2. Get reports submitted within the selected period
    const reports = await Report.find({
      createdAt: {
        $gte: start,
        $lte: end,
      },
    }).populate("reporter");

    // 3. Initialize EVERY user with zero reports/interventions
    const summary = {};

    eligibleUsers.forEach((user) => {
      summary[user._id.toString()] = {
        name: user.fullname,
        totalReports: 0,
        interventions: 0,
      };
    });

    // 4. Add submitted reports to the appropriate user
    reports.forEach((report) => {
      if (!report.reporter) return;

      const id = report.reporter._id.toString();

      // In case a report belongs to a user that wasn't
      // included in the users query
      if (!summary[id]) return;

      // if (!summary[id]) {
      //   summary[id] = {
      //     name: report.reporter.fullname,
      //     totalReports: 0,
      //     interventions: 0,
      //   };
      // }

      summary[id].totalReports++;

      // Count intervention
      if (
        report.interventions &&
        typeof report.interventions === "string" &&
        !/^(nil|nill|none|n\/a|na|no|no intervention|no interventions|not applicable|-|0)$/i.test(
          report.interventions.trim(),
        ) &&
        report.interventions.trim().length > 0
      ) {
        summary[id].interventions++;
      }
    });

    // 5. Convert object to array
    const formatted = Object.values(summary);

    // 6. Generate Excel using the COMPLETE summary
    const excel = await generateExcel(formatted, startDate, endDate);

    res.status(200).json({
      message: "Summary generated successfully!",
      data: formatted,
      files: {
        excel,
      },
    });
  } catch (error) {
    console.error("Weekly summary error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// get reports by fields
export const getReportFieldsSummary = async (req, res) => {
  try {
    const { startDate, endDate, fields } = req.query;

    if (!fields) {
      return res.status(400).json({
        success: false,
        message: "Fields are required",
      });
    }

    const fieldArray = fields.split(",");

    const allowedFields = Object.keys(Report.schema.paths).filter(
      (key) => Report.schema.paths[key].instance === "String",
    );

    const validFields = fieldArray.filter((f) => allowedFields.includes(f));

    if (validFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided",
      });
    }

    const now = new Date();

    let start = startDate ? new Date(startDate) : new Date(now);
    if (!startDate) {
      const day = now.getDay();
      start.setDate(now.getDate() - day);
    }
    start.setHours(0, 0, 0, 0);

    let end = endDate ? new Date(endDate) : new Date(now);
    end.setHours(23, 59, 59, 999);

    const reports = await Report.find({
      createdAt: {
        $gte: start,
        $lte: end,
      },
    })
      .select([...validFields, "workStation", "reporter", "createdAt"])
      .sort({ createdAt: -1 })
      .populate("reporter", "fullname");

    // Build response dynamically
    const result = {};

    validFields.forEach((field) => {
      result[field] = reports
        .map((r) => {
          const value = r[field];

          if (!isMeaningfulValue(value)) return null;

          return {
            value,
            workStation: r.workStation,
            createdAt: r.createdAt,
            reporter: r.reporter
              ? {
                  // id: r.reporter._id,
                  fullname: r.reporter.fullname,
                  // role: r.reporter.role,
                }
              : null,
          };
        })
        .filter(Boolean);
    });

    res.status(200).json({
      success: true,
      fields: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
