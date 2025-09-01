const express = require('express');
const Employee = require('../models/Employee');
const Project = require('../models/Project');
const { headAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/head/dashboard
// @desc    Get head of department dashboard stats
// @access  Private (Head)
router.get('/dashboard', headAuth, async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments({ department: req.user.department });
    const totalProjects = await Project.countDocuments({ department: req.user.department });
    const pendingProjects = await Project.countDocuments({ 
      department: req.user.department, 
      workingStatus: 'pending' 
    });
    const completedProjects = await Project.countDocuments({ 
      department: req.user.department, 
      workingStatus: 'completed' 
    });

    res.json({
      totalEmployees,
      totalProjects,
      pendingProjects,
      completedProjects
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/head/employees
// @desc    Get all employees in head's department
// @access  Private (Head)
router.get('/employees', headAuth, async (req, res) => {
  try {
    const employees = await Employee.find({ department: req.user.department })
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/head/projects
// @desc    Get all projects in head's department
// @access  Private (Head)
router.get('/projects', headAuth, async (req, res) => {
  try {
    const projects = await Project.find({ department: req.user.department })
      .populate('assignedEmployees.employee', 'name email empId')
      .sort({ createdAt: -1 });
    
    res.json(projects);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
