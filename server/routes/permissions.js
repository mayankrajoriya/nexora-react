import { Router } from 'express'
import { authenticate } from '../lib/auth.js'
import { connectMasterDB } from '../lib/mongodb.js'
import Company from '../models/master/Company.js'
import User from '../models/master/User.js'
import { ALL_PAGE_KEYS, ALWAYS_ALLOWED_PAGES, ROLE_HIERARCHY, PLAN_PAGES } from '../lib/permissions.js'

const router = Router()
router.use(authenticate)

// GET /api/permissions/my — returns effective page permissions for the current user
router.get('/my', async (req, res) => {
  try {
    // Super admin always has full access to all pages
    if (req.user.role === 'super_admin') {
      return res.json({ success: true, data: { allowedPages: ALL_PAGE_KEYS, isFullAccess: true } })
    }

    await connectMasterDB()
    const company = await Company.findById(req.user.companyId).select('allowedPages subscription').lean()

    // Plan-based maximum pages (default to 'free' for new/existing companies without a plan)
    const planKey = company?.subscription?.plan || 'free'
    const planPages = PLAN_PAGES[planKey] || PLAN_PAGES.free

    // Company-level allowed pages: if empty, use plan pages directly.
    // Always intersect with plan pages so super_admin can't manually add pages beyond the plan.
    const rawAllowed = company?.allowedPages?.length > 0 ? company.allowedPages : planPages
    const companyAllowed = rawAllowed.filter((p) => planPages.includes(p))

    // Admin gets all company-allowed pages (subject to plan), but no user-level restriction
    if (ROLE_HIERARCHY[req.user.role] >= ROLE_HIERARCHY['admin']) {
      const result = [...new Set([...ALWAYS_ALLOWED_PAGES, ...companyAllowed])]
      return res.json({ success: true, data: { allowedPages: result, isFullAccess: false } })
    }

    // Manager / User: further restricted by their per-company pagePermissions
    const user = await User.findById(req.user.userId).select('companies').lean()
    const assignment = user?.companies?.find(
      (c) => c.companyId?.toString() === req.user.companyId?.toString()
    )
    const userPages = assignment?.pagePermissions

    let effective
    if (userPages && userPages.length > 0) {
      effective = companyAllowed.filter((p) => userPages.includes(p))
    } else {
      effective = companyAllowed
    }

    const result = [...new Set([...ALWAYS_ALLOWED_PAGES, ...effective])]
    return res.json({ success: true, data: { allowedPages: result, isFullAccess: false } })
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message })
  }
})

export default router
