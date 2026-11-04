# Crispy Craig AR Hunt

This is the AR scavenger hunt I made for Crispy Cones. You open it on your phone, look around the store for Craig, and take a picture if you find him. The picture can be shown to an employee when you order.

There is also an admin side for hiding Craig, changing the weekly schedule, checking player counts, and leaving notes for the other admins.

## What I used

- Next.js
- Supabase for accounts, settings, schedules, notes, and saved placements
- the open 8th Wall engine for camera tracking
- Three.js for the 3D Craig model
- Vercel for the actual website

The site still opens without Supabase while working locally, but none of that preview data gets saved. The real admin pages only work for accounts marked as admins in Supabase.

## Running it locally

1. Run `npm install`
2. Copy `.env.example` to `.env.local`
3. Put the Supabase URL and keys in `.env.local`
4. Run the SQL files in `supabase/migrations` in order
5. Turn on anonymous sign-ins in Supabase Auth
6. Run `npm run dev`

The migration named `202609030001_admin_analytics_notes_folders.sql` adds the player stats, notes, and Tests/General placement folders. The stats are made from actual rows in `hunt_sessions`; there is no fake chart data.

## Staff accounts

Staff log in at `/staff-login`. Customers never need that page.

For Supabase invite emails, the button link in the invite template should be:

```text
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/staff-set-password
```

Also set the Supabase Auth Site URL to the real website URL. After someone accepts the invite, this SQL makes them an admin:

```sql
update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.id = u.id
  and lower(u.email) in (lower('first@example.com'), lower('second@example.com'));
```

## Hiding Craig

Go to **Admin → Place** on a phone.

First, point the camera at something permanent with a lot of detail, like a mural, menu, or decorated wall. Do not use a blank wall, TV screen, shiny reflection, chair, or decoration that gets moved around. That first picture is how other phones figure out where they are.

Once the green map points show up, tap the surface where Craig should stand. You can rotate him and move him on X, Y, and Z. Then follow the left, stop, and right directions. Those extra views give the player more than one way to recognize the area.

Placements start in the **Tests** folder. Move a finished one to **General** when it is actually ready to use.

On the player side, Craig stays hidden until:

- camera tracking is normal
- a saved view has stayed steady
- matching views agree about the same location when more than one is visible
- real, stable map points make a flat surface directly underneath his feet

If the app is not sure, it shows nothing instead of putting Craig somewhere random. Moving points from people, chairs, trays, and other objects are ignored as much as the browser tracking data allows.

This still needs to be tested in the real store on actual iPhones and Android phones. Desktop testing cannot prove that a hiding spot will track correctly in restaurant lighting.

## If placement uploads fail

Run these two migrations in the same Supabase project used by Vercel:

- `202609020001_ar_scan_storage.sql`
- `202609020002_placement_snapshots.sql`

They create the `ar-maps` storage bucket and its admin upload rules. A Vercel deploy does not run Supabase migrations for you.

## Vercel

Import the GitHub repo into Vercel and add the values from `.env.example` in the project environment variables. Camera access needs HTTPS, so the Vercel version is the easiest way to test on a phone.

## Dev vision

Admins can open `/play` and use the DEV VISION tools. It shows the tracking points, reference matches, surface checks, and common objects the phone can recognize. It is just for debugging. Object boxes do not decide where Craig goes, and regular customers do not download the vision model.

The camera frames stay on the device. The vision model runs in a local web worker. A saved diagnostics report contains numbers and a stage log, not camera pictures.

## Checks I run before pushing

```bash
npm run test:vision
npm run lint
npm run build
```

The original STL is in `assets/source`. The smaller GLB that phones load is in `public/models`.

8th Wall's framework is open source, but the SLAM engine package has its own limited-use license and needs the 8th Wall credit left on the camera screen.
