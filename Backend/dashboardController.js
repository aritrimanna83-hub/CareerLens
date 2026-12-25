
const Resume = require("./resume");
const PracticeSession = require("./practiceSession");

// Get dashboard statistics for logged-in user
const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.id;

        // Count uploaded resumes
        const totalResumes = await Resume.countDocuments({
            userId
        });

        // Get all practice sessions
        const sessions = await PracticeSession.find({
            userId
        });

        const totalPracticeSessions = sessions.length;

        // Count completed sessions
        const completedSessions = sessions.filter(
            session => session.status === "Completed"
        );

        const totalCompletedSessions = completedSessions.length;

        // Calculate average score percentage
        let totalPercentage = 0;

        completedSessions.forEach(session => {
            const maximumScore = session.questions.length * 10;

            if (maximumScore > 0) {
                totalPercentage +=
                    (session.totalScore / maximumScore) * 100;
            }
        });

        const averageScore =
            totalCompletedSessions > 0
                ? Number(
                    (totalPercentage / totalCompletedSessions).toFixed(2)
                  )
                : 0;

        // Get five most recent practice sessions
        const recentSessions = await PracticeSession.find({
            userId
        })
            .sort({ createdAt: -1 })
            .limit(5)
            .select("category difficulty totalScore status createdAt");

        res.status(200).json({
            success: true,
            dashboard: {
                totalResumes,
                totalPracticeSessions,
                totalCompletedSessions,
                averageScore,
                recentSessions
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getDashboardStats
};
