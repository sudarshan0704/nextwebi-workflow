const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const Employee = require('../models/Employee');
const { headAuth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/projects
// @desc    Create a new project (Head of Department only)
// @access  Private (Head)
router.post('/', [
  headAuth,
  body('name', 'Project name is required').not().isEmpty(),
  body('startDate', 'Start date is required').not().isEmpty(),
  body('endDate', 'End date is required').not().isEmpty(),
  body('workingStatus', 'Working status is required').isIn(['pending', 'in-progress', 'completed', 'on-hold'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description, startDate, endDate, workingStatus, assignedEmployees } = req.body;

  try {
    // Create new project
    const project = new Project({
      name,
      description,
      startDate,
      endDate,
      workingStatus,
      department: req.user.department,
      assignedBy: req.user.id,
      assignedEmployees: assignedEmployees || []
    });

    await project.save();

    // Populate employee details
    await project.populate('assignedEmployees.employee', 'name email empId');

    res.json(project);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private (Head)
router.get('/:id', headAuth, async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      department: req.user.department
    }).populate('assignedEmployees.employee', 'name email empId');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private (Head)
router.put('/:id', [
  headAuth,
  body('name', 'Project name is required').not().isEmpty(),
  body('startDate', 'Start date is required').not().isEmpty(),
  body('endDate', 'End date is required').not().isEmpty(),
  body('workingStatus', 'Working status is required').isIn(['pending', 'in-progress', 'completed', 'on-hold'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description, startDate, endDate, workingStatus, assignedEmployees } = req.body;

  try {
    let project = await Project.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    project.name = name;
    project.description = description;
    project.startDate = startDate;
    project.endDate = endDate;
    project.workingStatus = workingStatus;
    project.assignedEmployees = assignedEmployees || project.assignedEmployees;

    await project.save();

    // Populate employee details
    await project.populate('assignedEmployees.employee', 'name email empId');

    res.json(project);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private (Head)
router.delete('/:id', headAuth, async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.remove();

    res.json({ message: 'Project removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST /api/projects/:id/assign-employee
// @desc    Assign employee to project
// @access  Private (Head)
router.post('/:id/assign-employee', [
  headAuth,
  body('employeeId', 'Employee ID is required').not().isEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { employeeId } = req.body;

  try {
    // Check if employee exists in the department
    const employee = await Employee.findOne({
      _id: employeeId,
      department: req.user.department
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found in your department' });
    }

    // Check if project exists
    const project = await Project.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if employee is already assigned
    const alreadyAssigned = project.assignedEmployees.find(
      assignment => assignment.employee.toString() === employeeId
    );

    if (alreadyAssigned) {
      return res.status(400).json({ message: 'Employee is already assigned to this project' });
    }

    // Assign employee to project
    project.assignedEmployees.push({
      employee: employeeId,
      assignedDate: new Date()
    });

    await project.save();

    // Populate employee details
    await project.populate('assignedEmployees.employee', 'name email empId');

    res.json(project);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project or Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE /api/projects/:id/remove-employee/:employeeId
// @desc    Remove employee from project
// @access  Private (Head)
router.delete('/:id/remove-employee/:employeeId', headAuth, async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Remove employee from project
    project.assignedEmployees = project.assignedEmployees.filter(
      assignment => assignment.employee.toString() !== req.params.employeeId
    );

    await project.save();

    // Populate employee details
    await project.populate('assignedEmployees.employee', 'name email empId');

    res.json(project);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;
