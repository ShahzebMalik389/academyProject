const Teacher = require("../models/Teacher");
const Timetable = require("../models/Timetable");
const Assignment = require("../models/Assignment");

const getTeacherProfile = async (userId, email) => {
  return (
    (await Teacher.findOne({ user: userId, status: "active" }).lean()) ||
    (await Teacher.findOne({
      email: String(email || "").toLowerCase(),
      user: null,
      status: "active",
    }).lean())
  );
};

const getTeacherCourseNames = async (userId, email) => {
  const teacher = await getTeacherProfile(userId, email);
  if (!teacher) return [];

  const [timetableCourses, assignmentCourses] = await Promise.all([
    Timetable.distinct("course", { teacher: userId }),
    Assignment.distinct("course", { teacher: userId }),
  ]);

  return [
    ...new Set(
      [teacher?.assignedCourse, ...timetableCourses, ...assignmentCourses]
        .filter((course) => typeof course === "string")
        .map((course) => course.trim())
        .filter(Boolean)
    ),
  ];
};

module.exports = { getTeacherProfile, getTeacherCourseNames };
