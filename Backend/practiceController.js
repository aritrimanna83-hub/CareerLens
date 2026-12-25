
const Resume = require("./resume");
const PracticeSession = require("./practiceSession");
const InterviewQuestion = require("./interviewQuestion");
const { generateText } = require("./services/geminiService");

// ==========================================
// 1. AI ANSWER EVALUATION
// ==========================================

const evaluateAnswer = async (
    questionText,
    userAnswer,
    correctAnswer,
    difficulty
) => {
    const prompt = `
You are an experienced technical interviewer and professional interview evaluator.

Evaluate the candidate's answer fairly and objectively.

QUESTION:
${questionText}

DIFFICULTY:
${difficulty}

REFERENCE ANSWER:
${correctAnswer || "Use your technical knowledge to evaluate the answer."}

CANDIDATE'S ANSWER:
${userAnswer}

Evaluate the answer using these criteria:
1. Accuracy
2. Relevance
3. Clarity
4. Completeness

Return ONLY valid JSON in this exact structure:

{
    "score": 0,
    "feedback": "Detailed feedback",
    "accuracy": 0,
    "relevance": 0,
    "clarity": 0,
    "completeness": 0,
    "strengths": ["Strength 1"],
    "weaknesses": ["Weakness 1"],
    "improvedAnswer": "A better version of the candidate's answer",
    "recommendations": ["Recommendation 1"]
}

IMPORTANT:
- All scores must be integers between 0 and 10.
- Do not give high scores to incorrect or irrelevant answers.
- Consider the difficulty level.
- If the answer is empty, give a score of 0.
- Return JSON only. Do not include Markdown.
`;

    const response = await generateText(prompt);

    const cleanedResponse = response
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const result = JSON.parse(cleanedResponse);

    const validateScore = (value) => {
        const score = Number(value);

        if (!Number.isFinite(score)) return 0;

        return Math.max(0, Math.min(10, Math.round(score)));
    };

    return {
        score: validateScore(result.score),
        feedback: result.feedback || "Evaluation completed.",
        accuracy: validateScore(result.accuracy),
        relevance: validateScore(result.relevance),
        clarity: validateScore(result.clarity),
        completeness: validateScore(result.completeness),
        strengths: Array.isArray(result.strengths)
            ? result.strengths
            : [],
        weaknesses: Array.isArray(result.weaknesses)
            ? result.weaknesses
            : [],
        improvedAnswer: result.improvedAnswer || "",
        recommendations: Array.isArray(result.recommendations)
            ? result.recommendations
            : []
    };
};


// ==========================================
// 2. START STATIC PRACTICE
// ==========================================

const startPractice = async (req, res) => {
    try {
        const {
            category,
            difficulty = "Easy",
            questionIds
        } = req.body;

        if (!category) {
            return res.status(400).json({
                success: false,
                message: "Category is required."
            });
        }

        if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
            return res.status(400).json({
                success: false,
                message: "Invalid difficulty level."
            });
        }

        if (
            !Array.isArray(questionIds) ||
            questionIds.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one question."
            });
        }

        const questions = await InterviewQuestion.find({
            _id: { $in: questionIds },
            category,
            difficulty
        });

        if (questions.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No matching questions found."
            });
        }

        const session = await PracticeSession.create({
            userId: req.user.id,
            category,
            difficulty,
            interviewMode: "Static",
            questions: questions.map((question) => ({
                questionId: question._id,
                questionText: question.question,
                topic: question.topic || category,
                questionType: "Technical",
                referenceAnswer: question.answer,
                userAnswer: "",
                score: 0,
                feedback: ""
            })),
            totalScore: 0,
            status: "In Progress"
        });

        return res.status(201).json({
            success: true,
            message: "Practice session started successfully.",
            sessionId: session._id,
            questions: session.questions.map((question) => ({
                questionId: question.questionId,
                questionText: question.questionText,
                topic: question.topic
            }))
        });

    } catch (error) {
        console.error("Start Practice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to start practice session.",
            error: error.message
        });
    }
};


// ==========================================
// 3. GENERATE PERSONALISED AI INTERVIEW
// ==========================================

const generateAIInterview = async (req, res) => {
    try {
        const {
            resumeId,
            difficulty = "Medium",
            questionCount = 10,
            interviewType = "Technical"
        } = req.body;

        if (!resumeId) {
            return res.status(400).json({
                success: false,
                message: "Resume ID is required."
            });
        }

        if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
            return res.status(400).json({
                success: false,
                message: "Invalid difficulty level."
            });
        }

        if (
            !Number.isInteger(Number(questionCount)) ||
            Number(questionCount) < 1 ||
            Number(questionCount) > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Question count must be between 1 and 20."
            });
        }

        if (!["Technical", "HR", "Mixed"].includes(interviewType)) {
            return res.status(400).json({
                success: false,
                message: "Interview type must be Technical, HR, or Mixed."
            });
        }

        const resume = await Resume.findOne({
            _id: resumeId,
            userId: req.user.id
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: "Resume not found."
            });
        }

        if (
            !resume.resumeText ||
            resume.resumeText.trim().length < 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Resume does not contain enough readable text."
            });
        }

        const prompt = `
You are an expert technical interviewer and recruitment specialist.

Analyse the candidate's resume and create a personalised interview.

CANDIDATE RESUME:
${resume.resumeText.substring(0, 20000)}

INTERVIEW DIFFICULTY:
${difficulty}

INTERVIEW TYPE:
${interviewType}

NUMBER OF QUESTIONS:
${Number(questionCount)}

INSTRUCTIONS:

1. Carefully analyse the candidate's skills, projects, education and experience.
2. Generate questions based on the actual information in the resume.
3. Do not generate generic questions unrelated to the candidate.
4. Include project-based questions when projects are mentioned.
5. Ask questions that test whether the candidate genuinely understands the technologies listed.
6. Adjust question complexity according to the difficulty level.
7. For HR interviews, focus on communication, motivation, teamwork and career goals.
8. For Mixed interviews, include both technical and HR questions.
9. Do not invent work experience or projects that are not mentioned in the resume.
10. Generate exactly ${Number(questionCount)} questions.

Return ONLY valid JSON using this structure:

{
    "topics": [
        "Python",
        "Machine Learning"
    ],
    "questions": [
        {
            "questionText": "Explain a concept or ask a personalised question.",
            "topic": "Python",
            "questionType": "Technical",
            "referenceAnswer": "A detailed expected answer."
        }
    ]
}

The questionType must be one of:
Technical, Project, HR, General.

Return JSON only. No Markdown or additional explanation.
`;

        const response = await generateText(prompt);

        const cleanedResponse = response
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        const generatedData = JSON.parse(cleanedResponse);

        if (
            !generatedData ||
            !Array.isArray(generatedData.questions) ||
            generatedData.questions.length !== Number(questionCount)
        ) {
            throw new Error(
                "AI did not generate the expected number of questions."
            );
        }

        const validQuestionTypes = [
            "Technical",
            "Project",
            "HR",
            "General"
        ];

        const questions = generatedData.questions.map((question) => {
            if (
                !question.questionText ||
                !question.topic ||
                !question.referenceAnswer
            ) {
                throw new Error(
                    "AI generated an incomplete interview question."
                );
            }

            return {
                questionId: null,
                questionText: question.questionText,
                topic: question.topic,
                questionType: validQuestionTypes.includes(
                    question.questionType
                )
                    ? question.questionType
                    : "Technical",
                referenceAnswer: question.referenceAnswer,
                userAnswer: "",
                score: 0,
                feedback: "",
                aiEvaluation: {
                    accuracy: 0,
                    relevance: 0,
                    clarity: 0,
                    completeness: 0,
                    strengths: [],
                    weaknesses: [],
                    improvedAnswer: "",
                    recommendations: []
                }
            };
        });

        const topics = Array.isArray(generatedData.topics)
            ? generatedData.topics
            : [...new Set(questions.map((question) => question.topic))];

        const session = await PracticeSession.create({
            userId: req.user.id,
            resumeId: resume._id,
            interviewMode: "CV-Based",
            category: `${interviewType} CV Interview`,
            difficulty,
            questions,
            totalScore: 0,
            status: "In Progress"
        });

        return res.status(201).json({
            success: true,
            message: "Personalised AI interview generated successfully.",
            sessionId: session._id,
            resumeTitle: resume.title,
            interviewType,
            difficulty,
            topics,
            questions: session.questions.map((question, index) => ({
                questionIndex: index,
                questionText: question.questionText,
                topic: question.topic,
                questionType: question.questionType
            }))
        });

    } catch (error) {
        console.error("Generate AI Interview Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to generate AI interview.",
            error: error.message
        });
    }
};


// ==========================================
// 4. SUBMIT ANSWER - STATIC AND CV-BASED
// ==========================================

const submitAnswer = async (req, res) => {
    try {
        const { sessionId, questionId } = req.params;
        const { answer } = req.body;

        if (typeof answer !== "string" || !answer.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide an answer."
            });
        }

        const session = await PracticeSession.findOne({
            _id: sessionId,
            userId: req.user.id
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Practice session not found."
            });
        }

        if (session.status === "Completed") {
            return res.status(400).json({
                success: false,
                message: "This practice session is already completed."
            });
        }

        let question;
        let referenceAnswer;

        // CV-based interview: questionId parameter represents question index.
        if (session.interviewMode === "CV-Based") {
            const questionIndex = Number(questionId);

            if (
                !Number.isInteger(questionIndex) ||
                questionIndex < 0 ||
                questionIndex >= session.questions.length
            ) {
                return res.status(404).json({
                    success: false,
                    message: "Invalid interview question index."
                });
            }

            question = session.questions[questionIndex];
            referenceAnswer = question.referenceAnswer;

        } else {
            // Existing static interview.
            question = session.questions.find(
                (item) =>
                    item.questionId &&
                    item.questionId.toString() === questionId
            );

            if (!question) {
                return res.status(404).json({
                    success: false,
                    message: "Question not found in this session."
                });
            }

            const correctQuestion = await InterviewQuestion.findById(
                question.questionId
            );

            if (!correctQuestion) {
                return res.status(404).json({
                    success: false,
                    message: "Original interview question not found."
                });
            }

            referenceAnswer = correctQuestion.answer;
        }

        const evaluation = await evaluateAnswer(
            question.questionText,
            answer.trim(),
            referenceAnswer,
            session.difficulty
        );

        question.userAnswer = answer.trim();
        question.score = evaluation.score;
        question.feedback = evaluation.feedback;
        question.aiEvaluation = {
            accuracy: evaluation.accuracy,
            relevance: evaluation.relevance,
            clarity: evaluation.clarity,
            completeness: evaluation.completeness,
            strengths: evaluation.strengths,
            weaknesses: evaluation.weaknesses,
            improvedAnswer: evaluation.improvedAnswer,
            recommendations: evaluation.recommendations
        };

        await session.save();

        return res.status(200).json({
            success: true,
            message: "Answer evaluated successfully.",
            evaluation: {
                score: evaluation.score,
                feedback: evaluation.feedback,
                accuracy: evaluation.accuracy,
                relevance: evaluation.relevance,
                clarity: evaluation.clarity,
                completeness: evaluation.completeness,
                strengths: evaluation.strengths,
                weaknesses: evaluation.weaknesses,
                improvedAnswer: evaluation.improvedAnswer,
                recommendations: evaluation.recommendations
            }
        });

    } catch (error) {
        console.error("Submit Answer Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to evaluate answer.",
            error: error.message
        });
    }
};


// ==========================================
// 5. COMPLETE PRACTICE / AI INTERVIEW
// ==========================================

const completePractice = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const session = await PracticeSession.findOne({
            _id: sessionId,
            userId: req.user.id
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Practice session not found."
            });
        }

        if (session.status === "Completed") {
            return res.status(200).json({
                success: true,
                message: "Practice session is already completed.",
                totalScore: session.totalScore
            });
        }

        const totalQuestions = session.questions.length;

        if (totalQuestions === 0) {
            return res.status(400).json({
                success: false,
                message: "This session does not contain any questions."
            });
        }

        const totalScore = session.questions.reduce(
            (sum, question) => sum + (question.score || 0),
            0
        );

        const maximumScore = totalQuestions * 10;

        const percentage = Math.round(
            (totalScore / maximumScore) * 100
        );

        session.totalScore = totalScore;
        session.status = "Completed";

        await session.save();

        return res.status(200).json({
            success: true,
            message: "Practice session completed successfully.",
            report: {
                sessionId: session._id,
                interviewMode: session.interviewMode,
                category: session.category,
                difficulty: session.difficulty,
                totalQuestions,
                totalScore,
                maximumScore,
                percentage,
                status: session.status
            }
        });

    } catch (error) {
        console.error("Complete Practice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to complete practice session.",
            error: error.message
        });
    }
};


// ==========================================
// 6. GET PRACTICE HISTORY
// ==========================================

const getPracticeHistory = async (req, res) => {
    try {
        const sessions = await PracticeSession.find({
            userId: req.user.id
        })
            .populate(
                "questions.questionId",
                "question topic category difficulty"
            )
            .sort({ createdAt: -1 });

        const formattedSessions = sessions.map((session) => ({
            _id: session._id,
            resumeId: session.resumeId,
            interviewMode: session.interviewMode,
            category: session.category,
            difficulty: session.difficulty,
            totalScore: session.totalScore,
            status: session.status,
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
            questions: session.questions.map((question, index) => ({
                questionIndex: index,
                questionId: question.questionId?._id || null,
                questionText:
                    question.questionText ||
                    question.questionId?.question ||
                    "",
                topic:
                    question.topic ||
                    question.questionId?.topic ||
                    "",
                questionType: question.questionType,
                userAnswer: question.userAnswer,
                score: question.score,
                feedback: question.feedback,
                aiEvaluation: question.aiEvaluation
            }))
        }));

        return res.status(200).json({
            success: true,
            count: formattedSessions.length,
            sessions: formattedSessions
        });

    } catch (error) {
        console.error("Get Practice History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve practice history.",
            error: error.message
        });
    }
};


// ==========================================
// EXPORT ALL CONTROLLERS
// ==========================================

module.exports = {
    startPractice,
    submitAnswer,
    completePractice,
    getPracticeHistory,
    generateAIInterview
};
