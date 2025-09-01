const express = require('express');
const User = require('../models/User');
const Project = require('../models/Project');
const { adminAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/admin/heads
// @desc    Get all head of departments
// @access  Private (Admin)
router.get('/heads', adminAuth, async (req, res) => {
  try {
    const heads = await User.find({ role: 'head' }).select('-password');
    res.json(heads);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/admin/projects
// @desc    Get all projects (admin can view all)
// @access  Private (Admin)
router.get('/projects', adminAuth, async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('assignedEmployees.employee', 'name email empId')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(projects);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard stats
// @access  Private (Admin)
router.get('/dashboard', adminAuth, async (req, res) => {
  try {
    const totalHeads = await User.countDocuments({ role: 'head' });
    const totalProjects = await Project.countDocuments();
    const pendingProjects = await Project.countDocuments({ workingStatus: 'pending' });
    const completedProjects = await Project.countDocuments({ workingStatus: 'completed' });

    res.json({
      totalHeads,
      totalProjects,
      pendingProjects,
      completedProjects
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
