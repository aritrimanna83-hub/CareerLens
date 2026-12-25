
const InterviewQuestion = require("./interviewQuestion");

// =====================================
// 1. ADD INTERVIEW QUESTION
// =====================================

const addQuestion = async (req, res) => {
    try {
        const {
            category,
            topic,
            question,
            answer,
            difficulty
        } = req.body;

        if (!category || !topic || !question || !answer) {
            return res.status(400).json({
                success: false,
                message: "Please provide category, topic, question and answer."
            });
        }

        const newQuestion = await InterviewQuestion.create({
            category,
            topic,
            question,
            answer,
            difficulty: difficulty || "Easy"
        });

        return res.status(201).json({
            success: true,
            message: "Interview question added successfully!",
            question: newQuestion
        });

    } catch (error) {
        console.error("Add question error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add interview question."
        });
    }
};


// =====================================
// 2. GET ALL INTERVIEW QUESTIONS
// =====================================

const getAllQuestions = async (req, res) => {
    try {
        const questions = await InterviewQuestion.find()
            .select("-answer")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: questions.length,
            questions
        });

    } catch (error) {
        console.error("Get questions error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch interview questions."
        });
    }
};


// =====================================
// 3. GET QUESTIONS BY CATEGORY
// =====================================

const getQuestionsByCategory = async (req, res) => {
    try {
        const { category } = req.params;

        const questions = await InterviewQuestion.find({
            category: {
                $regex: `^${category}$`,
                $options: "i"
            }
        })
        .select("-answer")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            category,
            count: questions.length,
            questions
        });

    } catch (error) {
        console.error("Category questions error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch category questions."
        });
    }
};


// =====================================
// 4. GET QUESTIONS BY DIFFICULTY
// =====================================

const getQuestionsByDifficulty = async (req, res) => {
    try {
        const { difficulty } = req.params;

        const validDifficulties = ["Easy", "Medium", "Hard"];

        const selectedDifficulty = validDifficulties.find(
            item => item.toLowerCase() === difficulty.toLowerCase()
        );

        if (!selectedDifficulty) {
            return res.status(400).json({
                success: false,
                message: "Difficulty must be Easy, Medium or Hard."
            });
        }

        const questions = await InterviewQuestion.find({
            difficulty: selectedDifficulty
        }).select("-answer");

        return res.status(200).json({
            success: true,
            difficulty: selectedDifficulty,
            count: questions.length,
            questions
        });

    } catch (error) {
        console.error("Difficulty questions error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch questions by difficulty."
        });
    }
};


// =====================================
// 5. GET ANSWER OF A QUESTION
// =====================================

const getQuestionAnswer = async (req, res) => {
    try {
        const question = await InterviewQuestion.findById(
            req.params.id
        );

        if (!question) {
            return res.status(404).json({
                success: false,
                message: "Interview question not found."
            });
        }

        return res.status(200).json({
            success: true,
            question: question.question,
            answer: question.answer
        });

    } catch (error) {
        console.error("Get answer error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch answer."
        });
    }
};


// =====================================
// 6. EDIT INTERVIEW QUESTION
// =====================================

const updateQuestion = async (req, res) => {
    try {
        const { category, topic, question, answer, difficulty } = req.body;

        const allowedFields = {
            category,
            topic,
            question,
            answer,
            difficulty
        };

        const updates = {};

        for (const [key, value] of Object.entries(allowedFields)) {
            if (value !== undefined) {
                if (typeof value !== "string" || !value.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: `${key} cannot be empty.`
                    });
                }

                updates[key] = value.trim();
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update."
            });
        }

        if (
            updates.difficulty &&
            !["Easy", "Medium", "Hard"].includes(updates.difficulty)
        ) {
            return res.status(400).json({
                success: false,
                message: "Difficulty must be Easy, Medium or Hard."
            });
        }

        const updatedQuestion = await InterviewQuestion.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedQuestion) {
            return res.status(404).json({
                success: false,
                message: "Interview question not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Interview question updated successfully!",
            question: updatedQuestion
        });

    } catch (error) {
        console.error("Update question error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update interview question."
        });
    }
};


// =====================================
// 7. DELETE INTERVIEW QUESTION
// =====================================

const deleteQuestion = async (req, res) => {
    try {
        const deletedQuestion = await InterviewQuestion.findByIdAndDelete(
            req.params.id
        );

        if (!deletedQuestion) {
            return res.status(404).json({
                success: false,
                message: "Interview question not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Interview question deleted successfully!"
        });

    } catch (error) {
        console.error("Delete question error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete interview question."
        });
    }
};


// =====================================
// 6. EXPORT CONTROLLERS
// =====================================

module.exports = {
    addQuestion,
    updateQuestion,
    deleteQuestion,
    getAllQuestions,
    getQuestionsByCategory,
    getQuestionsByDifficulty,
    getQuestionAnswer
};
