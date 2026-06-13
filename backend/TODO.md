 - [ ] Update schemas with response model for admin enrollment list (course_title, user_id, enrolled_at)
 - [x] Add admin-only GET endpoint in app/routers/enrollment.py at /v1/enrollment/admin with pagination
- [ ] Implement SQL join between course_enrollments and courses ordered deterministically
- [ ] Run a quick sanity check (start server or run a sample curl) to verify 403 for non-admin and correct JSON for admin

