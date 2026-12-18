# Products and modules

| Product | Routes | Existing features mapped to the product |
| --- | --- | --- |
| دم‌دست · DameDast | `/`, `/#bookmarks`, `/#workbench` | General workspace, saved links and tags, browser clips, clock, calendar, search and desk utilities |
| دست‌پر · DastPor | `/dastpor`, `#transactions`, `#accounts`, `#assets`, `#installments`, `#budgets`, `#reports`, `#savings` | Wallets, transfers, recorded assets, imported snapshots, transactions, budgets, receivables, installment payments, reports, existing market prices and savings goals |
| سروسامون · SarOSamoon | `/sarosamoon`, `#tasks`, `#notes`, `#routines`, `#calendar`, `#goals` | Notes, labels, archives, tasks, calendar events, reminders, projects and existing habits. RoozBeRooz and personal goals live here. |
| سرزبون · SarZaboon | `/sarzaboon`, `#languageVocabulary`, `#languageLessons`, `#flashcards`, `#languageEssays`, `#learning` | Vocabulary, grammar and lesson annotations, essays, daily activity and learning calendar |

Existing hash links resolve to their product when opened. Existing applications start active for account continuity. The switcher can deactivate and activate internal applications. The general desk stays available. A disabled product retains its data, while its dedicated endpoints and writes through legacy sync return an access error. Legacy reads exclude records from disabled products. Re-activation restores access to the prior layout and data.

## RoozBeRooz

Routines run inside SarOSamoon. The feature has its own schedule rules, API, check-in history, and analysis. Tracking supports Boolean, numeric, duration in minutes, time, text and ratings. A check-in replaces the final value for one scheduled day. Absent days, skipped days, missed days and recorded values below target are represented separately. A skipped day and any unscheduled day are neutral for the streak. An open current day does not break the streak. A missed or below-target day does. Dates are evaluated in the routine's IANA time zone.

The weekly quota schedule uses a completion target within the week. The analytics panel uses the Saturday-start week and the selected Persian or Gregorian calendar month. A recorded target and completion result stay attached to each historical day when the target changes. Archiving retains the history for restore. The existing push service uses routine reminders for authenticated users with push enabled. Guest routines and check-ins stay in the local browser.
