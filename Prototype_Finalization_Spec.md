# Prototype Finalization Spec

Stock Trend Forecasting and Advisory Module for DITO CME Holdings Corp.

This file is written for the AI agent that will finalize and polish the working prototype. The prototype is a school project by BSIS 3C of TUP Manila for the Financial Management Information System case study. The screens already exist and work. The job is to make them correct, consistent, and able to fit any browser window.

---

## 0. How to use this file

Read the whole file before touching any code. Then follow the work order in section 10.

Rules for the agent:

1. Do not rewrite the app from scratch. Read the existing code first and improve it in place.
2. Keep the current tech stack, folder structure, and visual identity. Do not add a framework or a backend. Add a library only when the current stack cannot do the job, and explain why in the final report.
3. Never change anything listed in section 3. Those items are frozen because the group's paper and storyboard depend on them.
4. Do not build features that are not listed here. If something looks missing, write it in the final report and leave it alone.
5. Work in small steps. After each phase run the app, check the browser console, and test the window sizes in section 11.
6. Every requirement has an ID. In the final report mark each ID as Done, Partly done, or Not done, with one line of reason.
7. The buttons Send element and Send console errors seen in some screenshots belong to the editing tool. They are not part of the app. Ignore them.
8. If a requirement conflicts with the existing code and you cannot resolve it, keep the current behavior and report it. Do not guess.
9. Finish Phase 0 first and report what you found before changing any code.

---

## 1. Project context

The system is one module of a Financial Management Information System. It studies the daily closing price of DITO CME Holdings Corp. stock and helps the users answer four questions.

1. How has the price moved over the years?
2. Where is the price likely to go in the next 30 days?
3. What should the company do about it? The answer is Sell, Wait and watch, or Hold.
4. Which financial conditions explain the movement?

Method: Time Series Analysis using a 30 day moving average, a 90 day moving average, and a 30 day forecast.

The Trend and Forecast screen is the predictive part. The Recommendation and Drivers screen is the prescriptive part.

The prototype runs on public data only, has no backend, and is not financial advice.

### Roles

| Role | What the role does |
|---|---|
| Data Analyst | Logs in, uploads the daily price file, runs and reads the analysis |
| Controller | Logs in, reviews the results, reads and prints the report |

The CFO may have view only access. The Report shows a CFO view only note. No third account is needed.

### Screens

| No | Screen | Tag |
|---|---|---|
| 00 | Login | none |
| 01 | Dashboard | none |
| 02 | Data Import | none |
| 03 | Trend and Forecast | Predictive |
| 04 | Recommendation and Drivers | Prescriptive |
| 05 | Report | none |

Flow: Login, Dashboard, Data Import, file check, Trend and Forecast, Recommendation and Drivers, Report. A failed file check returns the user to Data Import.

---

## 2. Current state and known problems

These problems were observed in screenshots of the working prototype. Verify each one in Phase 0.

| ID | Screen | Observed problem |
|---|---|---|
| P1 | All | Layout does not scale. Frames do not fit the browser window and do not adapt when the window size changes. |
| P2 | Login | A SAMPLE DATA badge shows in the header even though the data is real. The role label reads as not yet with parentheses. |
| P3 | Dashboard | Stray dots appear on the chart. The daily change tile writes the word percent while other screens use the percent sign. |
| P4 | Data Import | The screen lists four checks, but the failed example uses a fifth rule, at least 120 records. |
| P5 | Data Import | A failed check shows only one problem and no row numbers. |
| P6 | Data Import | The two demo links carry a SAMPLE badge, which reads as fake data. |
| P7 | Trend and Forecast | The volume bars form a repeating wave, which does not look like real trading volume. |
| P8 | Trend and Forecast | The Day 30 forecast label overlaps the price line and the Low label. |
| P9 | Trend and Forecast | A large empty area sits under the chart because the side column is taller. |
| P10 | Recommendation and Drivers | The first driver text runs past the right edge of its card. The Why card is mostly empty. |
| P11 | Report | This is an older version. It has a sketch chart with only four points, SAMPLE tags, a fixed Oct 19 date, 927 records, a daily change of -1.67 percent, and a leftover caption quote at the bottom. |
| P12 | Report | Only two short limitation lines. The full list is missing. |
| P13 | Report | Prices use the peso sign, while other screens use plain numbers. |
| P14 | Several | Some text uses parentheses. The paper style does not. |
| P15 | All | Headers, cards, spacing, and label styles are not consistent from screen to screen. |
| P16 | Report and Recommendation | The header shows Data Analyst even when the story needs the Controller. The Controller account works, but role permissions are not clearly enforced. |

---

## 3. Frozen items. Do not change.

1. The six screen names and their order, exactly as in section 1.
2. The system name Stock Trend Forecasting and Advisory Module and the company name DITO CME Holdings Corp.
3. The three recommendation rules and their wording, shown in section 6.
4. The meaning of colors: red for Sell, amber for Wait and watch, green for Hold. The Predictive and Prescriptive tags stay green with a light green fill.
5. The five drivers, with this exact text and these exact amounts:
   1. Consolidated net loss after tax of Php 35.91 billion in FY2025, after Php 41.01 billion in FY2024
   2. Total liabilities of Php 306.21 billion against total assets of Php 206.21 billion
   3. Negative equity of Php 100.01 billion at the end of FY2025
   4. Interest expense of Php 18.58 billion in 2024
   5. Foreign exchange loss of Php 8.29 billion in 2024 and Php 7.32 billion in Q3 2025
6. The outside factors note: fuel prices and the peso to dollar rate are notes only and are not part of the forecast calculation.
7. The moving average, forecast, and accuracy calculations and the values they produce. Do not tune them.
8. The bundled price data. Do not edit, round, add, or invent any price.
9. The two demo accounts and the demo password in FR-L2.
10. The D logo.

---

## 4. Functional requirements

### 4.1 Global

| ID | Requirement | How to check |
|---|---|---|
| FR-G1 | A user must log in before seeing any screen. Opening any screen address without a session sends the user to Login. | Open the Report address in a new tab while logged out and confirm Login appears. |
| FR-G2 | The header shows the system name, the company name, Role followed by the role name, and a Logout button. Logout clears the session and returns to Login. | After logout, the browser Back button does not show a protected screen. |
| FR-G3 | The sidebar lists the five screens in order with their numbers. The current screen is highlighted. Before login the items show as locked. | Click through all five and check the highlight each time. |
| FR-G4 | One active dataset lives in shared state. The bundled real price file loads after login. Every screen reads from it. No screen holds hard coded numbers for price, averages, counts, dates, change, forecast, or recommendation. | Search the code for hard coded values from the reference table in section 6 and find none outside the data file and the tests. |
| FR-G5 | Formats are the same on every screen and in the Report. Prices show 2 decimals with no currency symbol. The unit Php appears in axis titles and labels. Percentages show a sign, 2 decimals, and the percent sign. Dates read like Oct 21, 2026. Big money amounts read like Php 35.91 billion. | Compare the same value on Dashboard, Trend and Forecast, and Report. |
| FR-G6 | Role permissions follow the matrix in 4.9. | Log in as each role and try every screen and button. |
| FR-G7 | When a valid new file is accepted, every screen updates without a page refresh. This covers tiles, charts, forecast, recommendation, and report. | Upload a valid file and watch all five screens change. |
| FR-G8 | The browser tab title is Stock Trend Forecasting and Advisory Module and the app has a favicon using the D logo. | Read the tab. |

### 4.2 Login

| ID | Requirement | How to check |
|---|---|---|
| FR-L1 | Fields for Username and Password and a Login button. Enter submits. The password is hidden and has a show and hide toggle. | Test with the keyboard only. |
| FR-L2 | Demo accounts: analyst01 is the Data Analyst, controller01 is the Controller, and the password for both is dito2026. Keep a small hint under the form that says Demo accounts for the prototype and lists them. | Log in with both accounts. |
| FR-L3 | A wrong entry shows: Wrong username or password. Please try again. An empty field shows: This field is required. | Try wrong and empty entries. |
| FR-L4 | After a good login the Dashboard opens and the header shows the role. | Check both roles. |
| FR-L5 | Remove the SAMPLE DATA badge from the header on every screen. The Login header shows Role: not signed in. | Look at the Login header. |
| FR-L6 | The session survives a browser refresh in the same tab and ends on logout or when the tab closes. | Refresh on the Dashboard. |

### 4.3 Dashboard

| ID | Requirement | How to check |
|---|---|---|
| FR-D1 | Four tiles: Latest price, Daily change, 30 day average, 90 day average. Daily change is red when negative, green when positive, and neutral gray when zero. | Check against section 6. |
| FR-D2 | Last updated shows the date of the last record in the active dataset. | Upload a shorter valid file and confirm the date changes. |
| FR-D3 | A closing price chart of the full range with an area fill and markers for the highest close, the lowest close, and the latest price. A tooltip shows the date and close on hover or touch. Remove the stray dots. | Hover across the chart and look for stray marks. |
| FR-D4 | The Current recommendation card shows the badge for the result, two reason lines each marked yes or no from live values, and a View recommendation button that opens screen 04. | Change the data and watch the badge. |
| FR-D5 | A Go to row with four buttons: Data Import, Trend and Forecast, Recommendation and Drivers, Report. | Click each. |
| FR-D6 | The recommendation card and the chart card have equal height on wide screens. | Look at 1366 by 768 and 1920 by 1080. |

### 4.4 Data Import

| ID | Requirement | How to check |
|---|---|---|
| FR-I1 | The file picker accepts CSV only and shows the file name and size. Upload and check stays disabled until a file is chosen. | Try a PDF and no file. |
| FR-I2 | Required columns are Date and Price. Optional columns are Open, High, Low, Vol., and Change %. A missing required column fails with a message that names the column. | Remove the Price column and upload. |
| FR-I3 | Before upload, the screen lists exactly five checks in this order: 1 No price is empty. 2 No date is repeated. 3 Dates are in order. 4 All prices are above zero. 5 File has at least 120 records. | Read the list. |
| FR-I4 | Dates in order accept a file sorted oldest first or newest first, because the source site exports newest first. The app sorts oldest first internally. A file with mixed order fails check 3. | Upload the bundled file reversed and a shuffled file. |
| FR-I5 | Accepted date formats are MM/DD/YYYY and YYYY-MM-DD. Any other format fails and names the first bad row. | Upload a file with a bad date. |
| FR-I6 | Volume values with K, M, or B suffixes convert to numbers. A blank volume is allowed. | Check the volume chart after upload. |
| FR-I7 | A failed result shows a red card titled File check failed. It lists every problem with its row number, shows the first 10, then says and N more. It states that the previous valid file stays in use. The button Fix the file and upload again clears the picker. | Upload the demo file with errors. |
| FR-I8 | A passed result shows a green card titled File check passed with all five checks ticked and one summary line that gives the record count, the first and last dates, and says no missing values and no repeated dates. The button Continue to Trend and Forecast opens screen 03. The accepted file becomes the active dataset. | Upload the bundled file. |
| FR-I9 | Two demo shortcuts: Use demo file loads the bundled real file and shows the passed result. Use demo file with errors loads a small built in file of about 23 rows that contains an empty price, a repeated date, a date out of order, and a price of zero, so it also fails the 120 record rule. Both carry a small DEMO badge and not SAMPLE. | Click both. |
| FR-I10 | The Controller sees this screen in read only mode. It shows a summary of the active dataset and the message Only the Data Analyst can upload files. Upload controls are disabled. | Log in as the Controller. |
| FR-I11 | Parsing happens in the browser. No file is sent anywhere. Files over 5 MB are refused with a clear message. | Try a large file. |

### 4.5 Trend and Forecast

| ID | Requirement | How to check |
|---|---|---|
| FR-T1 | The header shows the Predictive tag, the question What will the price do?, and the method line: Method: Time Series Analysis with 30 and 90 day moving averages and a 30 day forecast. | Read it. |
| FR-T2 | Two tabs: Price chart and Data table. | Switch both. |
| FR-T3 | Range buttons: 1M, 3M, 6M, 1Y, 2Y, All. The stat tiles Start, End, Change, High, Low, Average recompute for the chosen range. | Pick 3M and compare tiles with the data table. |
| FR-T4 | The chart shows the closing price line, the 30 day average line, the 90 day average line, the forecast line with a shaded 95 percent range, volume bars, year lines, and high and low markers. The tooltip shows the date, close, both averages, and volume. Legend items turn lines on and off. | Use every control. |
| FR-T5 | Volume uses the real Vol. column. The repeating wave is a bug. Volume sits in its own short panel under the price panel with its own scale. | Compare a known high volume day with the bars. |
| FR-T6 | The Day 30 forecast label never overlaps the price line or the Low label. When space is tight, show it only in the Forecast card. | Check at all sizes in section 11. |
| FR-T7 | Side cards: Summary with latest price, both averages, and Trend. Forecast with the day 30 value and the percent against the latest price. Accuracy check with Average difference, Largest difference, and MAPE. Each accuracy term has a short plain explanation on hover or tap. | Read each card. |
| FR-T8 | Under the Forecast card, one line states the real method used by the code, for example a straight line trend of the last 90 trading days. Read the code and write it exactly. State the horizon as trading days or calendar days, whichever the code uses. | Compare the line with the code. |
| FR-T9 | The accuracy check forecasts the last 30 known prices using only earlier data and compares them with the real prices. Do not change how it is calculated. | Read the code. |
| FR-T10 | The Data table tab lists all rows of the active dataset, newest first by default, with Date, Close, Open, High, Low, Volume, Change %, 30 day average, and 90 day average. Columns sort. 25 rows per page. A jump to date field is available. | Sort and page through. |
| FR-T11 | The Customize chart panel has From date and To date with validation, a checkbox for each layer, price scale Linear or Log, Auto fit price axis, and Reset view. It is collapsed by default under 1280 px width. | Try an end date before a start date. |
| FR-T12 | A Next button opens screen 04. | Click it. |

### 4.6 Recommendation and Drivers

| ID | Requirement | How to check |
|---|---|---|
| FR-R1 | The result follows the rules in section 6, using live values. | Test the three outcomes with prepared files. |
| FR-R2 | The result card shows SELL in red, WAIT AND WATCH in amber, or HOLD in green. The words always show, so color is never the only signal. A strip of the three options fills the active one. | Force each result. |
| FR-R3 | The three rules box shows the exact rule wording from section 6. | Read it. |
| FR-R4 | The Why card shows two lines, one for each condition, each marked yes or no with the live values. A no uses a gray cross. | Force a mixed result. |
| FR-R5 | A What this means sentence sits under the Why lines. Sell: Recent prices are below the longer trend and the forecast is still lower. The system advises Sell. Wait and watch: The signals do not agree, so the system advises waiting and watching. Hold: Recent prices are above the longer trend and the forecast is higher. The system advises Hold. | Read all three. |
| FR-R6 | The Drivers card shows the five frozen drivers as a numbered list. Text wraps and never runs past the card. | Check at 1024 px and 390 px width. |
| FR-R7 | The outside factors note reads: Outside factors, notes only: fuel prices and the peso to dollar rate. They help explain the price and are not part of the forecast calculation. | Read it. |
| FR-R8 | The disclaimer line reads: The forecast is only a guide and is not professional financial advice. A View report button opens screen 05. | Click it. |

### 4.7 Report

| ID | Requirement | How to check |
|---|---|---|
| FR-P1 | The Report is built entirely from live data. Remove every SAMPLE tag, the sketch chart, and the hard coded date, count, and daily change. | Upload a different valid file and watch the Report change. |
| FR-P2 | The header shows the title Stock Trend and Advisory Report, the company name, Data as of followed by the last date in the dataset, and a Print report button. | Read it. |
| FR-P3 | Summary tiles for Latest price, Daily change, 30 day average, and 90 day average. A strip below shows First price and date, Total change, Highest close and date, Lowest close and date, and Records. | Check against section 6. |
| FR-P4 | The chart is the same real daily chart used on Trend and Forecast, with both averages and the forecast, and carries the Predictive tag. | Compare the two charts. |
| FR-P5 | The recommendation block carries the Prescriptive tag and shows the result, the two reasons, the forecast value, and the accuracy line. | Read it. |
| FR-P6 | The drivers block shows the five frozen drivers and the outside factors note. | Read it. |
| FR-P7 | A Notes and limitations block with exactly these lines. Public data from Investing.com. Daily prices from the first date to the last date of the loaded file only. Forecast covers 30 days only. Stock prices are very volatile, so the forecast is only a guide and cannot promise what will happen. The recommendation follows fixed rules and is not professional financial advice. The drivers are not calculated inside the forecast. The system cannot confirm that prices match the source unless they are compared with it. The first and second lines must fill in the real dates from the data. | Read it. |
| FR-P8 | A CFO view only access note shows near the bottom. | Look for it. |
| FR-P9 | Print report opens the browser print dialog. The print style hides the sidebar, the header buttons, and the Go to row. The page is A4 portrait with 12 mm margins and fits one page when possible. If it needs two pages, no chart or table splits across the break. Colors stay, and the page still reads clearly in black and white. | Use print preview in Chrome and Edge. |
| FR-P10 | Remove the leftover italic quote at the bottom of the screen. | Scroll to the bottom. |

### 4.8 Errors and empty states

| ID | Requirement | How to check |
|---|---|---|
| FR-E1 | If no dataset is loaded, the Dashboard, Trend and Forecast, Recommendation and Drivers, and Report show the message No price data yet. Open Data Import to load a file, with a button that opens Data Import. | Clear the data in the code and load the app. |
| FR-E2 | While values compute, show a light loading placeholder and not a blank screen. | Throttle the browser CPU and reload. |
| FR-E3 | Every error message says what went wrong and how to fix it. Messages never apologize and are never vague. | Trigger each error. |

### 4.9 Role permissions

| Screen or action | Data Analyst | Controller |
|---|---|---|
| Dashboard | Yes | Yes |
| Data Import upload | Yes | No, read only |
| Trend and Forecast | Yes | Yes |
| Recommendation and Drivers | Yes | Yes |
| Report view | Yes | Yes |
| Print report | Yes | Yes |

---

## 5. Non functional requirements

| ID | Area | Requirement | How to check |
|---|---|---|---|
| NFR-1 | Performance | First load under 3 seconds on a normal laptop. Recalculation after an upload of up to 5000 rows under 1 second. Chart redraw after a resize feels instant and causes no layout jump. | Time it with the browser tools. |
| NFR-2 | Compatibility | Works in the latest Chrome, Edge, and Firefox on Windows. Works at 100 and 125 percent Windows display scaling. | Test each browser. |
| NFR-3 | Offline use | After the files are downloaded, the app runs without internet. Bundle fonts, icons, and libraries locally. No CDN links. | Turn off the network and reload. |
| NFR-4 | Accuracy | All numbers come from one shared calculation module. A small test or script checks the reference values in section 6. | Run the test. |
| NFR-5 | Reliability | No uncaught errors. The console is clean at load and during every flow. Invalid files never crash the app. | Watch the console. |
| NFR-6 | Usability | Plain wording, with the same names as the paper. Every action gives visible feedback. The main flow from login to report takes under 2 minutes. | Time a first time user. |
| NFR-7 | Accessibility | Text contrast at least 4.5 to 1. Chart lines and borders at least 3 to 1. Everything works by keyboard with a visible focus ring. Inputs have labels. Color is never the only signal. The chart has a text summary and the Data table tab acts as its alternative. Motion respects the reduced motion setting. | Run an accessibility checker and tab through every screen. |
| NFR-8 | Security and privacy | Demo accounts only, and the README says so. No real personal data. CSV text is escaped before display. No dynamic code execution. Nothing leaves the browser. | Review the code. |
| NFR-9 | Maintainability | Thresholds live in one config: 30, 90, 120, the forecast horizon, and the file size limit. Colors live in CSS variables. Short comments explain logic that is not obvious. No dead code. No leftover console logs. | Review the code. |
| NFR-10 | Documentation | A README explains how to run the app, the demo accounts, the folder map, and how to replace the data file. One command or one file starts the app. | Follow the README on a clean copy. |
| NFR-11 | Consistency | A component looks and behaves the same on every screen. | Compare cards, buttons, tags, and tables across screens. |

---

## 6. Calculations and reference values

### Definitions

1. Work on the closing price column Price, sorted oldest first.
2. 30 day average: the mean of the last 30 closing prices. 90 day average: the mean of the last 90 closing prices. Do not round until display.
3. Daily change: the latest close against the previous close, in percent. It should match the Change % column of the last row within rounding.
4. Total change: the last close against the first close, in percent.
5. Highest close and lowest close use the Price column, not the High and Low columns.
6. Average price: the mean of Price over the selected range.
7. Trend label: Downward when the 30 day average is below the 90 day average. Upward when it is above. Flat when equal.
8. Forecast and accuracy: keep the existing code and results.

### Recommendation rules

Two conditions are checked. Condition A: the 30 day average is below the 90 day average. Condition B: the forecast for day 30 is below the latest price.

1. Sell: the 30 day average is below the 90 day average and the forecast is lower than the latest price.
2. Wait and watch: only one of those two conditions is true, so the signals are mixed.
3. Hold: the 30 day average is above the 90 day average and the forecast is higher than the latest price.

When two values are exactly equal, treat the condition as not met in either direction, so the result is Wait and watch. Compare unrounded values.

### Reference values

Use these to test the calculation module.

| Item | Original file used in the paper | Bundled file in the prototype now |
|---|---|---|
| Records | 928 | 930 |
| First date | Jan 3, 2023 | Jan 3, 2023 |
| Last date | Oct 19, 2026 | Oct 21, 2026 |
| Latest price | 0.59 | 0.59 |
| Daily change | -1.67% | 0.00% |
| 30 day average | 0.60 | 0.60 |
| 90 day average | 0.69 | 0.69 |
| First price | 2.81 | 2.81 |
| Total change | about -79% | -79.0% |
| Highest close | 3.69 on Oct 19, 2023 | 3.69 on Oct 19, 2023 |
| Lowest close | 0.54 on Oct 8, 2026 | 0.54 on Oct 8, 2026 |
| Average price | not recorded | 1.71 |
| Forecast day 30 | not recorded | 0.51, which is -13.2% against the latest price |
| Accuracy check | not recorded | Average difference 0.06, largest difference 0.11, MAPE 10.5% |
| Recommendation | Sell | Sell |

The first 928 rows of the bundled file should reproduce the original column. All rows should reproduce the prototype column. If any value does not match, report it and do not change the data.

---

## 7. Design polish

Keep the current identity: a navy header, a light background, sky blue highlights, the D logo, and the red, amber, and green meanings. This is a polish pass. Do not redesign.

The one memorable element on every analysis screen is the recommendation. Keep that the loudest thing. Everything around it stays quiet.

### 7.1 The window fit problem

The main complaint is that the layout does not scale or fit the browser window. The target behavior is below.

1. The app fills the whole browser window. The page itself never scrolls sideways.
2. Only the main content area scrolls. The header stays at the top and the sidebar stays in place, so there are no double scrollbars.
3. No container uses a fixed pixel width. Use fluid widths, grid with flexible columns, and relative units.
4. Text, spacing, and charts keep working at browser zoom from 80 to 150 percent.
5. Charts size to their container and redraw when the window or the sidebar changes size.

### 7.2 App shell

| Part | Rule |
|---|---|
| Header | Fixed height between 56 and 64 px. Holds the logo, system name, company name, role, and Logout. |
| Sidebar | About 232 px wide on desktop, collapsible. Holds the five screens. |
| Main area | Fills the rest. Padding follows the spacing scale. Content is centered with a maximum width of 1440 px on very wide screens. |
| Scrolling | Main area scrolls. Header and sidebar do not. |

### 7.3 Breakpoints

| Window width | Layout |
|---|---|
| 1280 px and wider | Full layout. Trend and Forecast has the chart on the left and the side cards on the right. |
| 1024 to 1279 px | Compact. Side cards are narrower. Customize chart is collapsed. |
| 768 to 1023 px | Sidebar collapses to a drawer opened from a menu button. Side cards move under the chart. Tiles show two per row. |
| Under 768 px | Single column. Tiles show two per row, then one per row under 420 px. Buttons go full width. Wide tables scroll inside their own container. |

### 7.4 Charts

1. Size from the container. Height is about 45 percent of the window height, never below 260 px and never above 560 px.
2. Redraw on resize with a short delay, about 100 ms.
3. Axis labels thin out on narrow widths and never overlap.
4. Chart text stays at least 11 px.
5. Tooltips stay inside the chart edges.
6. Keep the same colors for the same layers on every screen.

### 7.5 Visual system

Read the existing values from the code and move them into CSS variables. Do not change the look.

| Token group | Rule |
|---|---|
| Colors | Four to six base colors named by role: navy, sky blue tint, text, muted text, border, and the three signal colors for Sell, Wait and watch, and Hold. |
| Type | Keep the current fonts. Body text at least 14 px. Use rem units. Sentence case for labels. |
| Spacing | A scale of 4, 8, 12, 16, 24, 32, and 48 px. |
| Radius | One radius for controls and one slightly larger radius for cards. Nothing else. |
| Shadow | Cards use a border and no shadow. Only dropdowns, tooltips, and the print preview use a light shadow. |

### 7.6 Remove template chrome

1. Remove the small breadcrumb line above each page title, such as the number and screen name in capital letters. The title already says it.
2. Change small all capital labels, such as Latest price, Current recommendation, Why, and Drivers, to sentence case in the regular label style.
3. Use the monospace face only for numbers in the Data table and for the file summary line. Do not use it for labels.
4. Keep the numbers in the sidebar, because the screens are a real sequence.
5. Remove arrow symbols from the Go to buttons. Keep an arrow only on the forward buttons Continue to Trend and Forecast, Next, and View report.
6. No gradients as decoration. No entrance animations on sections. Hover effects only on buttons and links.
7. Motion is allowed only when it answers a user action, such as opening a drawer or confirming an upload.

### 7.7 Components

| Component | Rule |
|---|---|
| Page header | Title, optional tag, and one line for the question or method. Same position and size on every screen. |
| Cards | One border color, one radius, same inner padding. Equal height when side by side. |
| Buttons | Primary is navy with white text. Secondary is an outline. Disabled looks clearly disabled. A visible 2 px focus ring on every button. |
| Tags | Predictive and Prescriptive keep the light green fill with a green outline. DEMO uses a quiet gray. |
| Result card | Large word, strong color, always readable in black and white. |
| Tables | Sticky header, aligned numbers, scrolls inside its own container on small screens. |
| Messages | Passed uses green, failed uses red, both with an icon and text. Not color alone. |

### 7.8 Print

1. Use a print stylesheet for the Report.
2. Hide navigation, buttons, and the Go to row.
3. A4 portrait, 12 mm margins.
4. Avoid breaking inside a card, chart, or table.
5. Keep chart lines distinct in black and white by using different dash styles.

---

## 8. Wording rules for all screen text

1. Plain, short sentences. Sentence case for labels and messages. Screen names keep capital letters, as in the paper: Data Import, Trend and Forecast, Recommendation and Drivers.
2. No em dashes and no parentheses anywhere in screen text. Search the code for parentheses in visible strings and rewrite them. Known cases are the Outside factors label, the 120 record message, the Method line, the demo accounts hint, and the Role not yet label. Use the wordings given in this file.
3. Use the same terms as the paper: Data Analyst, Controller, 30 day average, 90 day average, Sell, Wait and watch, Hold, Predictive, Prescriptive.
4. Buttons say exactly what happens, and the same action keeps the same name through the flow. Use these labels: Login, Logout, Upload and check, Fix the file and upload again, Continue to Trend and Forecast, Next, View recommendation, View report, Print report, Reset view.
5. The 120 record message reads: File needs at least 120 records. Found 23.
6. Errors say what went wrong and how to fix it. They never apologize.
7. Do not use the word sample on screen for real data. Use DEMO only on the two demo shortcuts.

---

## 9. Open decisions for the group

The group has not decided these yet. Use the default until the group says otherwise, and list in the final report which defaults you used.

| No | Question | Default |
|---|---|---|
| 1 | Which data cut off should the bundled file use? | Keep the current bundled file through Oct 21, 2026. Never hard code the date or the count. |
| 2 | Add weak liquidity as a sixth driver? | No. If the group says yes, add: Current assets of about Php 6.73 billion against current liabilities of about Php 83.27 billion at the end of FY2025. |
| 3 | Can the Controller upload files? | No, read only, as in 4.9. |
| 4 | Percent sign or the word percent on screen? | Percent sign everywhere. |

---

## 10. Work order

| Phase | Work | Output |
|---|---|---|
| 0 Audit | Read all code. Map how data flows. Find hard coded numbers. Check problems P1 to P16. Change nothing. | AUDIT.md with findings and the file list |
| 1 Foundation | Build the shared data state and one calculation module. Add the config file and CSS variables. Remove hard coded numbers. | Reference values pass |
| 2 Layout | Build the app shell, the breakpoints, and fluid charts. Fix the window fit problem. | Window size tests pass |
| 3 Screens | Work in this order: Login, Dashboard, Data Import, Trend and Forecast, Recommendation and Drivers, Report. | All FR items done |
| 4 Print and accessibility | Print stylesheet, focus states, contrast, keyboard use, reduced motion. | NFR-7 and FR-P9 pass |
| 5 QA and report | Run the checklist in section 11. Write README, CHANGELOG, and the final report. | Final report |

---

## 11. QA checklist

### Window sizes

Test every screen at each size. At each size there must be no sideways page scroll, no clipped text, no overlapping text, and no empty gaps larger than a card.

| Size | Why |
|---|---|
| 1920 by 1080 | Desktop |
| 1536 by 864 | Common laptop with 125 percent scaling |
| 1366 by 768 | Small laptop |
| 1280 by 720 | Small desktop window |
| 1024 by 768 | Compact |
| 820 by 1180 | Tablet |
| 390 by 844 | Phone |

Also test browser zoom at 80, 100, 125, and 150 percent, and resize the window slowly while a chart is on screen.

### Flows

1. Log in as the Data Analyst. Walk from Dashboard to Report.
2. Upload the demo file with errors and confirm all problems list with row numbers.
3. Upload the bundled file and confirm the passed result.
4. Upload a file that is reversed. It must pass and give the same results.
5. Upload files that force Sell, Wait and watch, and Hold. Confirm each result.
6. Log in as the Controller. Confirm Data Import is read only and the Report prints.
7. Log out and confirm protected screens are locked.

### Data

1. Reference values in section 6 match.
2. Dashboard, Trend and Forecast, and Report show the same numbers.
3. Volume bars follow the real volume column.
4. The Data table numbers match the chart tooltip.

### Print

1. Print preview in Chrome and Edge fits one A4 page, or two pages with no split chart.
2. No buttons or sidebar show in print.

### Console

No errors or warnings at load or during any flow above.

---

## 12. Final deliverables

1. The updated app, running with the instructions in the README.
2. README.md.
3. CHANGELOG.md listing every change by requirement ID.
4. AUDIT.md from Phase 0.
5. Screenshots of every screen at 1920 by 1080, 1366 by 768, and 390 by 844, saved in a docs folder.
6. A final report with each requirement ID marked Done, Partly done, or Not done, a list of open decision defaults used, and anything you noticed but did not change.

### Definition of done

The work is done when every requirement is marked Done or has a stated reason, the QA checklist passes, the console is clean, nothing in section 3 changed, and the screens fit and read well at every size in section 11.
