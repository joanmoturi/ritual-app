# RITUAL

Personal reminders, routines and notes.

Website: https://joanmoturi.github.io/ritual-app/

This repository contains only the built public website and its Pages deployment
workflow. Backend source, service credentials and personal reminders/notes are not
stored here. Private account data is stored in a separate RITUAL Supabase project.

Sign in using the same email on each device to synchronize your notebook.
Existing device-only items must be imported explicitly after sign-in.
Closed-app push and optional AI are not enabled in this deployment.

The site is independent of the owner's other applications. GitHub project sites
share a browser origin, so application storage and the service worker are scoped
to `/ritual-app/`; this is not a separate-origin security boundary.
