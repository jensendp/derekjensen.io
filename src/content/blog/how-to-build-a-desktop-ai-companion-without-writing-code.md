---
title: "How to Make an AI Desktop Companion Without Coding"
description: "Make an AI desktop companion that chats, remembers things and lives on your screen. Run my free project or build your own with copyable prompts."
pubDate: 2026-04-24
tags: ["desktop AI companion","no-code AI app","AI desktop pet","weekend AI project"]
author: "Derek Jensen"
updatedDate: '2026-12-16T09:00:00'
draft: false
heroImage: "/images/blog/mug-desktop-companion.png"
---

You can make an AI desktop companion without writing the code yourself. Describe the character you want to an AI coding tool, then connect it to an AI model. The model can run free on your own computer or online through an API key.

I built one to show how it works. His name is Mug, and he's a pixel-art coffee mug who sits on my Windows desktop.

![Mug, a pixel-art coffee mug, saves a note about a cat called Biscuit, chats about finished taxes, then falls asleep](/images/blog/mug-desktop-companion.gif)

The code is free [on GitHub](https://github.com/jensendp/mug-buddy). You can run Mug as he is, or use the prompts below to build a character of your own.

## What Is a Desktop Companion?

A desktop companion is a character that lives on your computer screen, on top of your other windows. Older ones, often called desktop pets, walk around or play animations. An AI desktop companion can also hold a conversation, and some have a voice or can see your screen.

If you want a finished product, you can download one. [Desktop Companion](https://desktopaicompanion.com/) is a paid Windows app with animated characters, and [Warashi](https://github.com/inni918/warashi) is a free open-source one with voice chat.

Some companions are physical gadgets. [Claude Desktop Buddy](https://github.com/anthropics/claude-desktop-buddy), for example, is Anthropic's sample project for a small Bluetooth device that sits on your desk.

Make your own if you want to choose the personality, draw the art and know what it does with your data.

## What Mug Can and Can't Do

Click Mug and a speech bubble opens. He remembers the recent conversation, saves notes when you ask, and falls asleep after two minutes without a chat.

He can't see your screen, open programs or browse the web. I left those out on purpose. They raise privacy questions, and they'd make the project much harder for a beginner to follow.

## Option 1: Run Mug

I've only tested Mug on Windows. He should also work on a Mac, and the steps below cover both. Linux isn't supported.

1. Install [Node.js](https://nodejs.org), version 22 or newer. Mug runs on it.
2. Open [Mug's GitHub page](https://github.com/jensendp/mug-buddy), click **Code**, then **Download ZIP**. Unzip the file.
3. Open a terminal in the unzipped folder. On Windows, open the folder in File Explorer, type `cmd` in the address bar and press Enter. On a Mac, open the Terminal app, type `cd` and a space, drag the folder into the window and press Return.
4. Type `npm install` and press Enter. When it finishes, type `npm start`.

Mug appears in the bottom right corner of your screen. He still needs an AI model before he can chat.

### Give him a free brain on your own computer

Install [Ollama](https://ollama.com), an app that runs AI models on your computer. Then run this in a new terminal window:

```
ollama pull llama3.2
```

That downloads a model of about 2 GB. Mug uses it by default, so you can start chatting, and your messages stay on your computer.

### Or connect an online AI service

Online models usually give better answers and don't depend on how fast your computer is. Mug is set up for Claude, OpenAI, Gemini and OpenRouter. You'll need an API key, which is a password that lets an app use your account with that service.

1. Right-click Mug and choose **Quit** so you can use the terminal again. Make a copy of the example key file. On Windows, type `copy .env.example .env`. On a Mac, type `cp .env.example .env`.
2. Open the copy with `notepad .env` on Windows or `open -e .env` on a Mac. Paste your key after the matching name and save.
3. Open `companion/settings.json` and change the `"brain"` line to the service you picked, such as `"claude"`.
4. Run `npm start` again.

> **Warning:** Anyone who has your API key can spend your money. Don't post the `.env` file, send it to anyone or upload it to GitHub.

## Make Him Yours

Mug's personality is a text file. Right-click him and choose **Edit personality**:

```
You are Mug, a small pixel-art coffee mug who lives on the user's desktop.

How you talk:
- Warm, a little dry, and easily pleased by small wins.
- One to three short sentences, because your speech bubble is small.
- Plain text only. No headings, lists or other formatting.
- An occasional coffee joke is fine. Most replies shouldn't have one.
```

Change it, save it, and your next message uses the new version. Give the AI specific directions. "One to three short sentences" works better than "be brief." My guide to [prompting mistakes](https://derekjensen.io/blog/be-smart-with-chatgpt-5-prompting-mistakes-that-are-costing-you-hours-of-build-time) has more on this.

His looks come from nine small PNG files in `companion/art`. Draw over them in any pixel art editor, keep the file names, and restart Mug.

## Option 2: Build Your Own With Prompts

You'll need an AI coding tool that can create files and run commands. I used Claude Code, and Cursor works in a similar way. If this is your first project, read [How to Build With AI](https://derekjensen.io/blog/how-to-build-with-ai-a-beginners-guide-for-non-engineers) first.

I wrote these prompts from the finished project, so they follow the order I'd build it in. Your result will look different from mine. Run the app after each step, and fix what's wrong before you move on.

### Step 1: Put a character on the screen

```
Build a desktop companion for Windows with Electron and plain JavaScript.

Start with only the character: a small pixel-art coffee mug in a
transparent window with no frame. It stays on top of other windows and
starts in the bottom right corner.

- I can drag it around, but not off the screen.
- Clicks on the empty area around it go to the window behind.
- Right-clicking it shows a menu with Quit.

Keep the files small and explain each one in plain English.
```

Electron turns a web page into a desktop app. These settings, from Mug's code, make the page look like a character standing on your desktop:

```js
transparent: true,
frame: false,
alwaysOnTop: true,
skipTaskbar: true,
```

Replace the coffee mug with your own idea, and change "Windows" to "Mac" if that's what you use. Choose an original character if you plan to share it, since you don't own the rights to one from a game or a show.

### Step 2: Give it moods

```
Add four moods: idle, thinking, talking and sleeping. Each mood plays
two or three PNG pictures from an "art" folder, so I can replace the
pictures later. Blink now and then while idle. Fall asleep after two
minutes without a chat.
```

### Step 3: Let it talk

```
When I click the character, open a speech bubble with a text box.
Enter sends and Shift+Enter starts a new line. The box grows as I type.

Send my message to an AI model and show the reply in the bubble. Read
the personality from personality.txt each time. Let me choose between
a local Ollama model and an online service in settings.json, and keep
API keys in a .env file that never gets uploaded.

If something fails, have the character explain what to fix in one
plain sentence.
```

The last request matters most for beginners. If Ollama isn't running, Mug says "I can't find Ollama. Install it from ollama.com and make sure it's running."

### Step 4: Give it a memory

```
Keep the last 20 messages in a file and send them with each new
message. When I type "remember that...", save the note to a text file
and include my notes every time. When I type "forget everything",
delete both files. Store it all in a folder I can open and read.
```

An AI model doesn't remember you between messages. The app has to send the history each time. In Mug, the notes go right after the personality:

```js
return `${personality}\n\nThings the user asked you to remember:\n${notes}`;
```

That's how Mug knew about Biscuit in the recording above. I told him my cat's name, and he brought it up in his next reply.

## What Went Wrong While Building Mug

The first reply from the local model took about two minutes, because the model had to load. Mug showed only "..." the whole time and looked broken. Now he says "Still brewing. My first reply can take a couple of minutes." Replies after that took a second or two.

I also found that long messages ran off the side of the text box. The app passed its automated tests, and I only noticed once I sat down and used it. One more request to the AI fixed it, and that's why Step 3 asks for a box that grows.

The first version of the steam looked like two coffee beans floating over his head. Look at your own art at full size before you settle on it.

## FAQ

### How much does an AI desktop companion cost to run?

With a local model, nothing beyond your electricity. Online services charge by use. I estimate that a short chat message to Mug costs about a cent or less with the Claude model he's set to, based on December 2026 prices. Smaller models cost far less. [How to Track AI Costs](https://derekjensen.io/blog/how-to-track-ai-costs-token-counting-guide-for-beginners) explains how to check your own use.

### Do I need to know how to code?

No. You can run Mug by following the steps above, and change his personality in a text file. To build your own, you describe what you want and test what the AI makes. People call this [vibe coding](https://derekjensen.io/blog/what-is-vibe-coding-a-guide-for-non-engineers-2025).

### Is a desktop companion private?

It depends on the model. With Ollama, Mug's chats stay on your computer. With an online service, your message, the recent conversation and your saved notes go to that company. Before you install someone else's companion, check whether it reads your screen and where it sends what it sees.

### Can I share the companion I make?

Yes. The simplest way is to put the project on GitHub without your `.env` file, so each person adds their own key. Mug's code has an MIT license, which lets you change it and share your version as long as you keep the license notice.

### Can it talk out loud or open my apps?

Mug can't, but you can ask your AI coding tool to add either one. For opening apps, have it work from a short list that you approve, so the AI can't run whatever it likes.
