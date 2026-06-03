# ================================================================
# TWZ Ltd â€” Project Run Script
# Run this from inside the project folder
# ================================================================

param(
  [string]$Action = "dev"
)

function Write-Menu {
  Write-Host "
================================================" -ForegroundColor Cyan
  Write-Host "  TWZ Ltd" -ForegroundColor Cyan
  Write-Host "================================================" -ForegroundColor Cyan
  Write-Host "  [1] Start development server" -ForegroundColor White
  Write-Host "  [2] Run migrations" -ForegroundColor White
  Write-Host "  [3] Undo last migration" -ForegroundColor White
  Write-Host "  [4] Fresh migrate (undo all + migrate)" -ForegroundColor White
  Write-Host "  [5] Run seeders" -ForegroundColor White
  Write-Host "  [6] Generate new module" -ForegroundColor White
  Write-Host "  [7] Run tests" -ForegroundColor White
  Write-Host "  [8] Open Swagger docs in browser" -ForegroundColor White
  Write-Host "  [9] Exit" -ForegroundColor White
  Write-Host ""
}

do {
  Write-Menu
  $choice = Read-Host "Choose action"

  switch ($choice) {
    "1" { npm run dev }
    "2" { npx sequelize-cli db:migrate }
    "3" { npx sequelize-cli db:migrate:undo }
    "4" {
      $confirm = Read-Host "This drops all tables. Are you sure? (yes/no)"
      if ($confirm -eq "yes") {
        npx sequelize-cli db:migrate:undo:all
        npx sequelize-cli db:migrate
      }
    }
    "5" { npx sequelize-cli db:seed:all }
    "6" {
      $moduleName = Read-Host "Module name (e.g. Product, Patient)"
      $writeRoles = Read-Host "Write roles (comma-separated, default: admin)"
      if (-not $writeRoles) { $writeRoles = "admin" }
      $readRoles  = Read-Host "Read roles (comma-separated, default: admin,inspector,user)"
      if (-not $readRoles) { $readRoles = "admin,inspector,user" }

      # Inline module generator
      $m   = $moduleName
      $ml  = $moduleName.ToLower()
      $mp  = $ml + "s"
      $wr  = ($writeRoles -split ',' | ForEach-Object { "'$($_.Trim())'" }) -join ', '
      $rr  = ($readRoles  -split ',' | ForEach-Object { "'$($_.Trim())'" }) -join ', '

      # Service
@"
// services/$ml.service.js
const { $m } = require('../models');
const { getPagination } = require('../utils/paginate');

const create$m = async (data) => {
  return await $m.create(data);
};

const getAll${m}s = async (query) => {
  const { limit, offset, paginate } = getPagination(query);
  const { count, rows } = await $m.findAndCountAll({ limit, offset, order: [['createdAt','DESC']], distinct: true });
  return { ${mp}: rows, pagination: paginate(count) };
};

const get${m}ById = async (id) => {
  const item = await $m.findByPk(id);
  if (!item) { const e = new Error('$m not found'); e.status = 404; throw e; }
  return item;
};

const update$m = async (id, updates) => {
  const item = await get${m}ById(id);
  Object.assign(item, updates);
  await item.save();
  return item;
};

const delete$m = async (id) => {
  const item = await get${m}ById(id);
  item.status = 'INACTIVE';
  await item.save();
  return item;
};

module.exports = { create$m, getAll${m}s, get${m}ById, update$m, delete$m };
"@ | Set-Content "services/$ml.service.js" -Encoding UTF8

      # Controller
@"
// controllers/$ml.controller.js
const ${ml}Service = require('../services/$ml.service');
const asyncHandler  = require('../utils/asyncHandler');

const create  = asyncHandler(async (req, res) => { const item = await ${ml}Service.create$m(req.body);                        res.status(201).json({ success: true, message: '$m created', data: item }); });
const getAll  = asyncHandler(async (req, res) => { const result = await ${ml}Service.getAll${m}s(req.query);                  res.status(200).json({ success: true, data: result }); });
const getOne  = asyncHandler(async (req, res) => { const item = await ${ml}Service.get${m}ById(req.params.id);                res.status(200).json({ success: true, data: item }); });
const update  = asyncHandler(async (req, res) => { const item = await ${ml}Service.update$m(req.params.id, req.body);         res.status(200).json({ success: true, message: '$m updated', data: item }); });
const remove  = asyncHandler(async (req, res) => { const item = await ${ml}Service.delete$m(req.params.id);                  res.status(200).json({ success: true, message: '$m deactivated', data: item }); });

module.exports = { create, getAll, getOne, update, remove };
"@ | Set-Content "controllers/$ml.controller.js" -Encoding UTF8

      # Routes
@"
const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/$ml.controller');
const { verifyToken, authorise } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: ${m}s
 *   description: $m management
 */

/** @swagger
 * /api/v1/${mp}:
 *   post:
 *     summary: Create $m
 *     tags: [${m}s]
 *     responses:
 *       201: { description: Created }
 */
router.post('/',     verifyToken, authorise([$wr]), controller.create);

/** @swagger
 * /api/v1/${mp}:
 *   get:
 *     summary: List all ${mp}
 *     tags: [${m}s]
 *     responses:
 *       200: { description: List }
 */
router.get('/',      verifyToken, authorise([$rr]), controller.getAll);

/** @swagger
 * /api/v1/${mp}/{id}:
 *   get:
 *     summary: Get $m by ID
 *     tags: [${m}s]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Found }
 *       404: { description: Not found }
 */
router.get('/:id',   verifyToken, authorise([$rr]), controller.getOne);
router.put('/:id',   verifyToken, authorise([$wr]), controller.update);
router.delete('/:id',verifyToken, authorise([$wr]), controller.remove);

module.exports = router;
"@ | Set-Content "routes/$ml.routes.js" -Encoding UTF8

      Write-Host "
  [OK] Module '$moduleName' generated:" -ForegroundColor Green
      Write-Host "       services/$ml.service.js" -ForegroundColor Yellow
      Write-Host "       controllers/$ml.controller.js" -ForegroundColor Yellow
      Write-Host "       routes/$ml.routes.js" -ForegroundColor Yellow
      Write-Host "
  [NEXT] Add to app.js:" -ForegroundColor Cyan
      Write-Host "       const ${ml}Routes = require('./routes/$ml.routes');" -ForegroundColor White
      Write-Host "       app.use('/api/v1/$mp', ${ml}Routes);" -ForegroundColor White
    }
    "7" { npm test }
    "8" { Start-Process "http://localhost:5000/api-docs" }
    "9" { Write-Host "Goodbye!"; exit }
    default { Write-Host "  Invalid choice" -ForegroundColor Red }
  }
} while ($choice -ne "9")
