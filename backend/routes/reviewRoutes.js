const express = require("express");

const {
    createReview,
    getReviewHistory
} = require("../controllers/reviewController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createReview);

router.get("/history", protect, getReviewHistory);

module.exports = router;