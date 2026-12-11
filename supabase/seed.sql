-- KBYOU demonstration seed.
-- Every person and activity here is SYNTHETIC DEMO CONTENT (is_demo = true, names end in "(Demo)").
-- Club names and venues come from the Office of International Affairs, Kasem Bundit University:
--   https://oia.kbu.ac.th/clubs-activities/  (retrieved 2026-12-11)
-- Demo accounts start with a random, unusable password. Run `npm run demo:credentials` to give each
-- account its own strong password (written to the git-ignored demo-credentials.local.md).

do $$
declare
  pw text;
  u record;
begin
  for u in
    select * from (values
      ('11111111-1111-4111-8111-000000000001'::uuid, 'mali@demo.kbyou.app',   'Mali (Demo)',   'student'),
      ('11111111-1111-4111-8111-000000000002'::uuid, 'kenji@demo.kbyou.app',  'Kenji (Demo)',  'student'),
      ('11111111-1111-4111-8111-000000000003'::uuid, 'ploy@demo.kbyou.app',   'Ploy (Demo)',   'student'),
      ('11111111-1111-4111-8111-000000000004'::uuid, 'aung@demo.kbyou.app',   'Aung (Demo)',   'student'),
      ('11111111-1111-4111-8111-000000000005'::uuid, 'lin@demo.kbyou.app',    'Ajarn Lin (Demo)', 'teacher'),
      ('11111111-1111-4111-8111-000000000006'::uuid, 'mod@demo.kbyou.app',    'Moderator (Demo)', 'staff'),
      ('11111111-1111-4111-8111-000000000007'::uuid, 'sofia@demo.kbyou.app',  'Sofia (Demo)',  'student'),
      ('11111111-1111-4111-8111-000000000008'::uuid, 'nat@demo.kbyou.app',    'Nat (Demo)',    'student')
    ) as t(id, email, name, mtype)
  loop
    pw := extensions.crypt(encode(extensions.gen_random_bytes(32), 'base64'), extensions.gen_salt('bf'));
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, pw, now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('display_name', u.name, 'member_type', u.mtype, 'is_demo', true),
      now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
      'email', now(), now(), now());
  end loop;
end $$;

-- Profiles (rows were created by the auth trigger). Demo flag is set here, never from sign-up metadata.
update public.profiles set is_demo = true where id::text like '11111111-1111-4111-8111-%';

update public.profiles p set
  faculty = v.faculty, major = v.major, academic_year = v.yr, bio = v.bio, onboarded = true
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, 'Business Administration', 'International Business', 2::smallint, 'Demo profile. Plays guitar badly, makes great iced tea. Looking for people to practise Thai with.'),
  ('11111111-1111-4111-8111-000000000002'::uuid, 'Communication Arts', 'Digital Media', 1::smallint, 'Demo profile. New in Bangkok, into rhythm games and finding the best khao man gai.'),
  ('11111111-1111-4111-8111-000000000003'::uuid, 'Engineering', 'Computer Engineering', 3::smallint, 'Demo profile. Badminton most evenings. Happy to teach beginners.'),
  ('11111111-1111-4111-8111-000000000004'::uuid, 'Information Technology', 'Software Development', 2::smallint, 'Demo profile. Speaks Burmese, English and some Thai. Board-game collector.'),
  ('11111111-1111-4111-8111-000000000005'::uuid, 'Liberal Arts', null, null, 'Demo profile. Teaches English communication; runs language-exchange sessions.'),
  ('11111111-1111-4111-8111-000000000006'::uuid, null, null, null, 'Demo moderator account for testing.'),
  ('11111111-1111-4111-8111-000000000007'::uuid, 'Fine and Applied Arts', 'Communication Design', 1::smallint, 'Demo profile. Exchange student. Sketchbook always in my bag.'),
  ('11111111-1111-4111-8111-000000000008'::uuid, 'Business Administration', 'Marketing', 4::smallint, 'Demo profile. Final year, trying to say yes to more things before graduating.')
) as v(id, faculty, major, yr, bio)
where p.id = v.id;

update public.comfort_prefs c set
  categories = v.cats::public.activity_category[], languages = v.langs::text[], group_size = v.gs::public.group_size_pref,
  availability = v.av::text[], mbti = v.mbti, share_mbti = v.mbti is not null, zodiac = v.zod, share_zodiac = v.zod is not null
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, '{music,social,language_exchange,food}', '{en,th}', 'medium', '{weekday_evening,weekend}', 'ENFP', 'leo'),
  ('11111111-1111-4111-8111-000000000002'::uuid, '{gaming,music,food}', '{en,ja}', 'small', '{weekday_evening,weekend}', 'INFP', null),
  ('11111111-1111-4111-8111-000000000003'::uuid, '{sports,volunteering,campus_life}', '{th,en}', 'medium', '{weekday_evening}', null, 'capricorn'),
  ('11111111-1111-4111-8111-000000000004'::uuid, '{gaming,education,language_exchange,music}', '{en,my,th}', 'small', '{weekday_afternoon,weekday_evening}', 'INTJ', null),
  ('11111111-1111-4111-8111-000000000005'::uuid, '{education,language_exchange,creative}', '{en,th,zh}', 'large', '{weekday_morning,weekday_afternoon}', null, null),
  ('11111111-1111-4111-8111-000000000006'::uuid, '{campus_life}', '{en,th}', 'any', '{}', null, null),
  ('11111111-1111-4111-8111-000000000007'::uuid, '{creative,social,food,language_exchange}', '{en,es}', 'small', '{weekend,weekday_afternoon}', 'ISFP', 'pisces'),
  ('11111111-1111-4111-8111-000000000008'::uuid, '{social,sports,food,campus_life}', '{th,en}', 'any', '{weekday_evening,weekend}', 'ESTP', null)
) as v(id, cats, langs, gs, av, mbti, zod)
where c.user_id = v.id;

update public.private_identity set student_id = v.sid
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, 'DEMO-650001'),
  ('11111111-1111-4111-8111-000000000002'::uuid, 'DEMO-660002'),
  ('11111111-1111-4111-8111-000000000003'::uuid, 'DEMO-640003'),
  ('11111111-1111-4111-8111-000000000004'::uuid, 'DEMO-650004'),
  ('11111111-1111-4111-8111-000000000007'::uuid, 'DEMO-660007'),
  ('11111111-1111-4111-8111-000000000008'::uuid, 'DEMO-630008')
) as v(id, sid)
where user_id = v.id;

insert into public.user_roles (user_id, role) values ('11111111-1111-4111-8111-000000000006', 'moderator');
update public.comfort_prefs set discoverable = false where user_id = '11111111-1111-4111-8111-000000000006';

-- Clubs listed by the KBU Office of International Affairs (names as published).
insert into public.clubs (name, source_url, is_official) values
  ('Chess Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Music Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Dance Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Badminton Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Basketball Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Table Tennis Club', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('KBU Band', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Buddy Program', 'https://oia.kbu.ac.th/clubs-activities/', true),
  ('Student Union of International Program', 'https://oia.kbu.ac.th/clubs-activities/', true);

insert into public.organizers (user_id, title, verified, verified_by, verified_at) values
  ('11111111-1111-4111-8111-000000000003', 'Badminton regular (demo)', true, '11111111-1111-4111-8111-000000000006', now()),
  ('11111111-1111-4111-8111-000000000005', 'Language-exchange host (demo)', true, '11111111-1111-4111-8111-000000000006', now()),
  ('11111111-1111-4111-8111-000000000001', null, false, null, null);
update public.organizers set verification_requested_at = now(), title = 'Open jam organiser (demo)'
 where user_id = '11111111-1111-4111-8111-000000000001';
-- Club links are assigned by moderators: Ploy is the Badminton Club's verified organizer;
-- Mali has asked to organize for the Music Club and is waiting for verification.
update public.organizers set club_id = (select id from public.clubs where name = 'Badminton Club') where user_id = '11111111-1111-4111-8111-000000000003';
update public.organizers set club_id = (select id from public.clubs where name = 'Music Club') where user_id = '11111111-1111-4111-8111-000000000001';
-- Teacher/staff identities are moderator-verified.
update public.profiles set identity_verified = true where id in ('11111111-1111-4111-8111-000000000005', '11111111-1111-4111-8111-000000000006');

-- Activities. Times are relative to when the seed runs so the demo always looks current.
insert into public.activities (id, organizer_id, club_id, title, category, starts_at, ends_at, location, description,
  capacity, languages, beginner_friendly, requires_university_approval, university_approval, is_demo)
values
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000003',
    (select id from public.clubs where name = 'Badminton Club'),
    'Sunset badminton doubles', 'sports',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '1 day 17 hours 30 minutes', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '1 day 19 hours',
    'Sport Complex, 11th floor, Kasem Tassana Building (Bld. 3)',
    'Casual doubles after class. We rotate partners every game so nobody sits out. Rackets available to borrow — just bring sports shoes and water. Never played? Perfect, Ploy will show you the basics in the first 15 minutes.',
    8, '{th,en}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000005', null,
    'Thai–English coffee exchange', 'language_exchange',
    date_trunc('hour', now()) + interval '3 hours', date_trunc('hour', now()) + interval '4 hours 30 minutes',
    'International Lounge, 2nd floor, Building 2',
    'Half the hour in Thai, half in English. Small tables of four, conversation cards on every table, no grammar lectures. Come with zero Thai or zero English — that is the point.',
    12, '{th,en}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000001',
    (select id from public.clubs where name = 'Music Club'),
    'Open jam night', 'music',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '3 days 18 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '3 days 20 hours 30 minutes',
    'Dance Studio 2 (next to the tennis court)',
    'Bring an instrument or just your voice. We will have a cajón, two acoustic guitars and a keyboard. Songs in any language. Listeners welcome too.',
    15, '{en,th}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-000000000004', null,
    'Board games & Mario Kart', 'gaming',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '2 days 16 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '2 days 19 hours',
    'International Lounge, 2nd floor, Building 2',
    'Codenames, Uno, Exploding Kittens and a Switch hooked up to the big screen. Rules explained in English and Thai. Snacks shared.',
    6, '{en,th,my}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000008', null,
    'Street food walk after class', 'food',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '5 days 17 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '5 days 19 hours',
    'Meet at the main gate',
    'A slow walk to four food stalls near campus. Everyone pays for their own food (budget around 150 THB). Vegetarian options at every stop.',
    10, '{th,en}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000006', '11111111-1111-4111-8111-000000000003', null,
    'Campus clean-up morning', 'volunteering',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '6 days 8 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '6 days 10 hours 30 minutes',
    'Meet at the Sport Complex entrance',
    'Two hours, gloves and bags provided. Free breakfast afterwards. A great way to meet people without needing to make small talk.',
    30, '{th,en}', true, true, 'approved', true),
  ('22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-000000000007', null,
    'Zine-making afternoon', 'creative',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '4 days 13 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '4 days 16 hours',
    'International Lounge, 2nd floor, Building 2',
    'Cut, glue, draw. We will each make a one-page zine about our first month at KBU and photocopy them for everyone. All materials provided.',
    8, '{en,es}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000008', '11111111-1111-4111-8111-000000000005', null,
    'Midterm study sprint', 'education',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '1 day 9 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '1 day 12 hours',
    'Library, quiet group room',
    'Pomodoro sessions: 25 minutes focus, 5 minutes chat. Bring whatever you are studying. A teacher is around to answer English writing questions.',
    20, '{en,th,zh}', true, false, 'not_required', true),
  ('22222222-2222-4222-8222-000000000009', '11111111-1111-4111-8111-000000000008', null,
    'Welcome mixer for new international students', 'social',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '8 days 17 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '8 days 20 hours',
    'International Lounge, 2nd floor, Building 2',
    'Name tags, icebreaker bingo and a small Thai snack table. Hosted by students, for students who just arrived. Waiting on university approval before final confirmation.',
    40, '{en,th}', true, true, 'pending', true),
  ('22222222-2222-4222-8222-000000000010', '11111111-1111-4111-8111-000000000002', null,
    'Golden-hour campus photo walk', 'campus_life',
    (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '2 days 17 hours', (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') + interval '2 days 18 hours 30 minutes',
    'Meet in front of Building 2',
    'Phones are fine. We will walk the campus at golden hour and share our five best shots in the group chat afterwards.',
    8, '{en,ja}', true, false, 'not_required', true);

-- Approved participants (keeps counters, participation and chat membership consistent).
do $$
declare r record; g uuid;
begin
  for r in select * from (values
    ('22222222-2222-4222-8222-000000000001'::uuid, '11111111-1111-4111-8111-000000000008'::uuid),
    ('22222222-2222-4222-8222-000000000001'::uuid, '11111111-1111-4111-8111-000000000004'::uuid),
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000001'::uuid),
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000007'::uuid),
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000004'::uuid),
    ('22222222-2222-4222-8222-000000000003'::uuid, '11111111-1111-4111-8111-000000000002'::uuid),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000002'::uuid),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000001'::uuid),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000003'::uuid),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000008'::uuid),
    ('22222222-2222-4222-8222-000000000006'::uuid, '11111111-1111-4111-8111-000000000008'::uuid),
    ('22222222-2222-4222-8222-000000000007'::uuid, '11111111-1111-4111-8111-000000000001'::uuid)
  ) as t(aid, uid)
  loop
    insert into public.activity_join_requests (activity_id, user_id, status, looking_for_buddy, decided_at)
      values (r.aid, r.uid, 'approved', true, now());
    insert into public.participations (activity_id, user_id) values (r.aid, r.uid);
    update public.activities set approved_count = approved_count + 1 where id = r.aid;
    select id into g from public.chat_groups where activity_id = r.aid;
    insert into public.chat_members (group_id, user_id) values (g, r.uid);
  end loop;
end $$;

-- Pending requests so organizer approval can be demonstrated immediately.
insert into public.activity_join_requests (activity_id, user_id, message, looking_for_buddy) values
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000007', 'I can sing but I do not play anything yet. Is that ok?', true),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000004', 'I can bring a cajón!', false),
  ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000002', 'First time trying Thai street food with people, very excited.', true);

-- A demo connection and a waiting request.
insert into public.buddy_matches (user_a, user_b, activity_id) values
  ('11111111-1111-4111-8111-000000000001', '11111111-1111-4111-8111-000000000004', '22222222-2222-4222-8222-000000000002');
insert into public.buddy_requests (from_user, to_user, message) values
  ('11111111-1111-4111-8111-000000000007', '11111111-1111-4111-8111-000000000001', 'Saw you are into language exchange too — want to go to the coffee exchange together?');

-- Demo chat history.
insert into public.messages (group_id, sender_id, body, created_at)
select g.id, m.sender, m.body, now() - m.ago
  from public.chat_groups g
  join (values
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000005'::uuid, 'Welcome everyone! Tables are by the window. Look for the yellow cards.', interval '2 hours'),
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000007'::uuid, 'Hola! My Thai is about five words, is that ok?', interval '100 minutes'),
    ('22222222-2222-4222-8222-000000000002'::uuid, '11111111-1111-4111-8111-000000000001'::uuid, 'Totally ok — I will sit with you. สวัสดีค่ะ 😊', interval '95 minutes'),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000004'::uuid, 'Bringing Codenames and a second controller. Anyone have Uno?', interval '50 minutes'),
    ('22222222-2222-4222-8222-000000000004'::uuid, '11111111-1111-4111-8111-000000000002'::uuid, 'I have Uno! See you there.', interval '45 minutes')
  ) as m(aid, sender, body, ago) on m.aid = g.activity_id;

insert into public.reports (reporter_id, target_type, target_id, reason, details) values
  ('11111111-1111-4111-8111-000000000008', 'activity', '22222222-2222-4222-8222-000000000005', 'other',
   'Demo report: is the 150 THB budget mentioned clearly enough? (Synthetic report for testing the moderator queue.)');

-- Notifications that the seeded actions above would have produced (seed writes bypass the RPCs).
insert into public.notifications (user_id, type, actor_id, activity_id, data, created_at) values
  ('11111111-1111-4111-8111-000000000001', 'join_request_received', '11111111-1111-4111-8111-000000000007', '22222222-2222-4222-8222-000000000003', '{"title":"Open jam night"}', now() - interval '40 minutes'),
  ('11111111-1111-4111-8111-000000000001', 'join_request_received', '11111111-1111-4111-8111-000000000004', '22222222-2222-4222-8222-000000000003', '{"title":"Open jam night"}', now() - interval '25 minutes'),
  ('11111111-1111-4111-8111-000000000001', 'buddy_request_received', '11111111-1111-4111-8111-000000000007', null, '{}', now() - interval '15 minutes'),
  ('11111111-1111-4111-8111-000000000001', 'join_request_approved', '11111111-1111-4111-8111-000000000005', '22222222-2222-4222-8222-000000000002', '{"title":"Thai–English coffee exchange"}', now() - interval '3 hours'),
  ('11111111-1111-4111-8111-000000000008', 'join_request_received', '11111111-1111-4111-8111-000000000002', '22222222-2222-4222-8222-000000000005', '{"title":"Street food walk after class"}', now() - interval '1 hour'),
  ('11111111-1111-4111-8111-000000000002', 'join_request_approved', '11111111-1111-4111-8111-000000000004', '22222222-2222-4222-8222-000000000004', '{"title":"Board games & Mario Kart"}', now() - interval '2 hours'),
  ('11111111-1111-4111-8111-000000000008', 'university_approval_changed', '11111111-1111-4111-8111-000000000006', '22222222-2222-4222-8222-000000000009', '{"title":"Welcome mixer for new international students","status":"pending"}', now() - interval '5 hours');
