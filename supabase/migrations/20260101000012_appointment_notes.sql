-- Migration 0012: appointment follow-up notes
--
-- The Missed Appointments screen lets a nurse add a note to a missed
-- visit, and appointments had no notes column, so this adds one.
-- Append-only by convention (see
-- appointmentService.addAppointmentNote): each note is appended with a
-- timestamp/author prefix rather than overwriting the column, so a
-- follow-up history isn't lost the way a plain overwrite would lose it.
-- A dedicated notes table would be more normalized but is unwarranted
-- complexity for a single free-text field with no independent lifecycle.

alter table public.appointments add column notes text;
