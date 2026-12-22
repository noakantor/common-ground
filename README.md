# Common Ground

A clickable demo of a community equipment library. Borrowers find, reserve, extend and contribute equipment; staff hand it over, inspect it and review new items.

There is no server, account or password. Everything you do is saved only in your own browser.

## Run it on your computer

These steps work on Mac and Windows. You only do steps 1 to 3 once.

### 1. Install Node.js

Download the **LTS** version from https://nodejs.org and install it with the default options. (Version 22.12 or newer in the 22 series, or 24 or newer.)

To check it, open **Terminal** (Mac) or **Command Prompt** (Windows) and type:

    node -v

You should see `v24` or similar. If it says the command isn't found, close the window, open a new one and try again.

### 2. Unzip the project and open its folder

Double-click `common-ground.zip` on a Mac, or right-click it and choose **Extract All** on Windows.

In Terminal or Command Prompt, type `cd` and a space, drag the `common-ground` folder (the one that contains `package.json`) into the window, and press Enter. If the folder is on a different drive on Windows, type `cd /d` instead of `cd`.

### 3. Install what the project needs

You need an internet connection for this step. It can take a minute or two.

    npm ci

### 4. Start the site

    npm run dev

It prints an address, normally **http://localhost:5173/**. Open that in your browser.

Keep the window open while you use the site. To stop it, press **Ctrl + C**. Next time, repeat the `cd` part of step 2 and then step 4.

## Using the demo

Click the profile button at the top right (the menu button on a phone):

- **Matan Levi** is a borrower and **Gali Cohen** is a staff member. Switch between them at any time.
- **Demo day** moves the story from June 10 to June 12, June 15 and July 6. You can only move forward.
- **Reset demo** takes you back to June 10 with 20 credits.

How It Works, Dashboard, Inventory and Requests & Issues are shown but not active, because they weren't designed. Staff pages need a tablet or computer.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| `npm` or `node` isn't found | Install Node.js (step 1), then open a new window. |
| Windows PowerShell says running scripts is disabled | Use Command Prompt instead. |
| `npm ci` can't find a lock file or `package.json` | You're in the wrong folder. Repeat step 2. |
| `Unsupported engine`, or an error mentioning your Node version | Install the current LTS version from https://nodejs.org. |
| The address isn't 5173 | That port was busy. Use the address it printed. |
| The demo looks stuck | Choose Reset demo in the profile menu. |

## For developers

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site and updates it as you edit |
| `npm test` | Tests the rules: credits, dates, availability |
| `npm run test:browser` | Tests full flows; needs Google Chrome installed |
| `npm run lint` | Checks the code style |
| `npm run build` | Makes the files to host, in `dist/` |
| `npm run preview` | Shows the built site from `dist/` |
| `npm run build:online` | Makes a copy for a host with one fixed address, in `dist-online/` |

When hosting `dist/`, send every unknown address to `index.html`.

- `src/domain`: all rules and sample content, with no interface code
- `src/ui`: shared components
- `src/borrower`, `src/staff`: one file per page
- `src/styles`: colors and text styles in `tokens.css`, then layout
- `tests`: browser tests
