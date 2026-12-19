# Requirements: Android Closed Testing Community

## 1. Product Goal

Build a community platform that helps Android developers find reliable
testers for Google Play closed testing through organised, reciprocal
testing cohorts.

Users can participate as: - **Developers:** Submit one or more Android
apps for testing and test other members' apps. - **Testers:** Join
cohorts and test apps without needing to own or submit an app.

The platform should encourage genuine app usage, useful feedback,
accountability, and completion of testing commitments.

## 2. User Accounts and Profiles

-   Users must be able to register and manage a profile.
-   A user may register multiple apps under one account.
-   Users may participate as testers even if they do not have an app.
-   A user's profile should show their registered apps, testing status,
    points, ranking, and participation history.
-   Each app must have its own matchmaking action and testing status.

## 3. App Registration

For each app, the developer must be able to provide: - App name and
description. - Android package name. - Google Play closed-testing opt-in
URL. - Google Play installation URL, when available. - Google Group
invitation URL, if the developer uses a Google Group (optional). -
Testing instructions and areas where feedback is requested.

The platform must validate that the required information is present
before an app can enter matchmaking.

## 4. Cohort Model

-   Testing is organised into fixed-size cohorts.
-   Target cohort size: **16 participants**.
-   Each participant with an app contributes one app to that cohort.
-   Every participant tests the other participants' apps, not their own.
-   A cohort of 16 therefore provides up to 15 testers for each app.
-   Users without an app may join as testers and help fill available
    places.
-   A user may have multiple registered apps, but may have only **one
    app in matchmaking or an active cohort at a time**.
-   Once an app completes its cohort cycle, the user may submit another
    app to matchmaking.
-   A user should not be assigned to multiple active cohorts
    simultaneously.

## 5. Matchmaking

-   Each registered app must have a **Join Matchmaking** action.
-   Matchmaking must assign the app and its owner to a suitable cohort.
-   Users joining only as testers must also be matched to a suitable
    cohort.
-   Matching should prioritise cohorts that need participants, while
    considering cohort capacity, app readiness, device compatibility,
    and user eligibility.
-   Prevent duplicate membership, duplicate app assignments, and
    overfilling.
-   Users should be informed of their assigned cohort and the next
    steps.
-   Do not display a public list or queue of individual cohorts.
-   The homepage may display aggregate platform activity, including:
    -   Number of active users/testers.
    -   Number of active cohorts.
    -   Number of apps currently being tested.
    -   Number of cohorts or places currently seeking participants.

## 6. Cohort Readiness and Start

A cohort must not start until: - Its participant capacity and app/tester
assignments are ready. - Every submitted app has the required testing
links and instructions. - Participants have confirmed their
commitment. - Each app has enough eligible testers assigned.

The platform should coordinate a common start for all participants in a
cohort and notify members when the cohort begins.

## 7. Testing Cycle and Commitments

-   The platform's planned testing cycle is **15 days**.
-   Participants are expected to remain committed throughout the cycle.
-   Testers must opt in to each assigned app using the official Google
    Play testing flow.
-   Testers should install and genuinely explore assigned apps.
-   The platform should support daily check-ins or activity
    confirmations as an accountability mechanism.
-   Testers should submit honest, useful feedback; positive feedback
    must never be required.
-   The platform must distinguish its own daily activity/check-in
    expectations from Google's official requirements. Google requires at
    least 12 opted-in testers to remain opted in continuously for at
    least 14 days for applicable personal developer accounts; Google
    does not specify 12 daily app opens as the requirement.
-   Each tester's qualification period is individual. A replacement
    tester cannot inherit the previous tester's elapsed time.

## 8. Dropouts and Replacement

-   Track participants who withdraw, become inactive, or fail to meet
    cohort commitments.
-   Maintain a standby pool or matching process for replacement testers.
-   Prioritise cohorts that are at risk of falling below the required
    tester count.
-   Show the actual eligible/committed tester count for each app, not
    only the total cohort membership.
-   A late replacement must be clearly marked as having their own new
    opt-in period.
-   Do not represent a cohort as meeting Google's continuous 14-day
    requirement unless the relevant individual tester records support
    that status.
-   Notify affected developers and cohort members when a dropout or
    replacement occurs.

## 9. Feedback and Testing History

-   Testers must be able to submit feedback for each assigned app.
-   Feedback should support bug reports, usability suggestions, general
    observations, and optional attachments where appropriate.
-   Record feedback timestamps and associate feedback with the relevant
    app, tester, and cohort.
-   Developers should be able to review feedback and optionally respond
    or record whether an issue was addressed.
-   Provide each app with a shareable public testing report URL.
-   The report should summarise the testing cycle, feedback, and
    relevant participation history.
-   Public reports must not expose tester email addresses or other
    private information.
-   Developers must be able to control whether individual feedback
    entries are publicly visible.
-   Reports are supporting records only; they must not claim to be
    official Google verification of opt-in status or production-access
    eligibility.

## 10. Points, Rewards, and Rankings

-   Award points to users who successfully complete their full testing
    commitments.
-   Reward genuine participation and useful feedback, not merely joining
    a cohort or submitting empty check-ins.
-   Maintain a points history so users can understand how points were
    earned or deducted.
-   Provide user rankings/leaderboards based on accumulated points.
-   Include safeguards against duplicate accounts, fake feedback, and
    credit/point farming.
-   Define and communicate the point-award rules clearly.
-   Incomplete or abandoned commitments may receive no completion reward
    and may affect a user's reliability standing.

## 11. Dashboards and Notifications

### User dashboard

-   Registered apps and their individual statuses.
-   Join Matchmaking action for each eligible app.
-   Current cohort and testing assignments.
-   Testing cycle progress and personal commitment status.
-   Feedback tasks and submission history.
-   Points, ranking, and completed-cycle history.

### Developer/app dashboard

-   Assigned testers and their statuses.
-   Opt-in and activity confirmations as reported by testers.
-   Feedback received and developer responses.
-   Cohort progress, dropouts, and replacements.
-   Shareable testing report.

### Notifications

Notify users about matchmaking results, cohort readiness, cycle start,
testing tasks, feedback requests, dropouts, replacements, and cycle
completion.

## 12. Privacy, Integrity, and Platform Boundaries

-   Do not publicly expose tester email addresses or sensitive account
    information.
-   Obtain user consent before sharing their email address with an app
    developer for closed-testing access.
-   Do not encourage fake installs, fabricated feedback, automated
    engagement, or guaranteed positive reviews.
-   Clearly explain that the platform cannot independently guarantee or
    certify Google's tester opt-in status unless supported by
    authoritative Google data.
-   Do not guarantee Google production access or approval.
-   Make clear that developers remain responsible for configuring their
    Google Play testing tracks and complying with Google Play policies.
