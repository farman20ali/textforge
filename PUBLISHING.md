# 📦 Publishing Guide - TextForge Extension

Complete guide for publishing TextForge to Chrome Web Store and Firefox Add-ons.

---

## 🚀 Quick Start (Production Build)

### 1. Build & Package
```bash
# Option A: Build everything at once
npm run build
cd packages/extension
npm run package

# Option B: Build and package in one command
cd packages/extension
npm run build && npm run package
```

This creates:
- `packages/extension/releases/textforge-chrome-v1.0.0.zip` (Chrome Web Store)
- `packages/extension/releases/textforge-firefox-v1.0.0.zip` (Firefox Add-ons)

### 2. Validate Before Upload
```bash
# Run validation script
node scripts/validate-extension.js
```

---

## 🌐 Chrome Web Store Publishing

### Initial Setup (One-Time)

#### 1. Create Developer Account
1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)
2. Pay the **$5 one-time registration fee**
3. Complete your developer profile

#### 2. Create New Item
1. Click **"New Item"** in the dashboard
2. Upload the zip file: `packages/extension/releases/textforge-chrome-v1.0.0.zip`
3. Fill in required fields:
   - **Name**: TextForge - Text Expansion & Automation
   - **Summary**: Professional text expansion tool with dynamic fields and powerful automation
   - **Description**: (See below for template)
   - **Category**: Productivity
   - **Language**: English

#### 3. Store Listing Assets

You'll need to create these images:

**Required:**
- **Icon** (128×128px): Extension icon
- **Small Tile** (440×280px): Main promotional image
- **Screenshots** (1280×800px or 640×400px): At least 1, recommended 5
  - Screenshot 1: Manager interface showing snippet library
  - Screenshot 2: Popup showing quick snippet access
  - Screenshot 3: Text expansion in action
  - Screenshot 4: Variables and placeholders
  - Screenshot 5: Settings/options page

**Optional:**
- **Marquee** (1400×560px): Featured listing image
- **YouTube video**: Demo/tutorial video

#### 4. Privacy & Compliance

**Privacy Policy** (Required if using permissions):
- Host your privacy policy at a public URL
- Include what data you collect (snippet content is local)
- Mention chrome.storage.local usage
- Example template:
  ```
   TextForge Privacy Policy

  Data Collection:
  - All snippets and settings are stored locally on your device
  - No data is transmitted to external servers
  - No personal information is collected
  - No analytics or tracking

  Permissions:
  - storage: Store your snippets locally
  - activeTab: Insert snippets into web pages
  - clipboardWrite: Copy snippets to clipboard

   Contact: alienhub.dev@gmail.com
  Last Updated: January 2026
  ```

**Single Purpose Description**:
```
TextForge provides text expansion and snippet management to increase productivity by allowing users to create, manage, and quickly insert frequently-used text snippets.
```

#### 5. Submit for Review
1. Click **"Submit for Review"**
2. Review time: typically 1-3 business days
3. You'll receive an email when approved/rejected

### Updating the Extension

#### Version Bump
1. Update version in `packages/extension/public/manifest.json`
   ```json
   "version": "1.0.1"
   ```

2. Rebuild and package:
   ```bash
   cd packages/extension
   npm run build
   npm run package
   ```

3. Upload new zip to Chrome Web Store dashboard
4. Update "What's New" section with changelog
5. Submit for review

#### Publishing Checklist
- [ ] Increment version number in manifest.json
- [ ] Test extension locally (load unpacked in chrome://extensions/)
- [ ] Run validation script: `node scripts/validate-extension.js`
- [ ] Build production: `npm run build`
- [ ] Create package: `npm run package`
- [ ] Update changelog in store listing
- [ ] Upload zip file to Chrome Web Store
- [ ] Submit for review

---

## 🦊 Firefox Add-ons Publishing

### Initial Setup (One-Time)

#### 1. Create Developer Account
1. Go to [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/)
2. Sign in with Firefox Account (free)
3. Complete developer profile

#### 2. Submit New Add-on
1. Click **"Submit a New Add-on"**
2. Choose **"On this site"**
3. Upload: `packages/extension/releases/textforge-firefox-v1.0.0.zip`
4. Choose distribution channel:
   - **Listed**: Publicly visible in Firefox Add-ons store
   - **Unlisted**: Only available via direct link

#### 3. Add-on Details
- **Name**: TextForge
- **Summary**: Professional text expansion and snippet automation
- **Description**: Full description (see template below)
- **Categories**: Productivity, Developer Tools
- **Tags**: text-expansion, snippets, productivity, automation
- **Support Email**: support@alienhub.example (replace with your real support email)
- **Support Website**: Your website/GitHub URL
- **Privacy Policy**: Same as Chrome (required)

#### 4. Technical Details
- **License**: MIT (or your choice)
- **Source code**: Optional but recommended (GitHub link)
- **Notes for Reviewer**: 
  ```
   TextForge is a text expansion extension that stores all data locally.
  No external API calls or data transmission.
  Uses chrome.storage.local for snippet storage.
  ```

#### 5. Submit for Review
- Review time: 1-7 days (manual code review)
- More strict than Chrome (code is manually reviewed)
- Be ready to answer questions about code

### Updating Firefox Add-on

Same process as initial submission:
1. Bump version in manifest.json
2. Build and package
3. Upload new version to Developer Hub
4. Provide version notes/changelog

---

## 📝 Store Listing Templates

### Description Template (Both Stores)

```markdown
# TextForge - Boost Your Productivity with Text Expansion

Stop typing the same things over and over. TextForge is a powerful text expansion tool that helps you create custom shortcuts for frequently used text.

## ✨ Key Features

### 🚀 Smart Text Expansion
- Create unlimited snippets with custom shortcuts
- Type shortcut + space to instantly expand text
- Works on any website - Gmail, Slack, Google Docs, and more
- Support for inputs, textareas, and contentEditable fields

### 💡 Dynamic Placeholders
- **{{date}}** - Insert current date
- **{{time}}** - Insert current time
- **{{cursor}}** - Position cursor after expansion
- **{{var:name}}** - Use variables for dynamic content
- Custom formatting for dates and times

### 📁 Organized Snippet Management
- Full-featured snippet manager
- Organize with folders and tags
- Search and filter snippets
- Import/export functionality
- Usage statistics and analytics

### ⚙️ Flexible Configuration
- Multiple trigger modes (Space, Tab, Enter, Ctrl+Space)
- Case-sensitive matching option
- Domain allow/block lists
- Customizable keyboard shortcuts

### 🔒 Privacy First
- All data stored locally on your device
- No cloud sync required (optional in future)
- No tracking or analytics
- Open source and transparent

## 🎯 Perfect For

- **Professionals**: Email templates, signatures, standard responses
- **Developers**: Code snippets, documentation, commit messages
- **Students**: Citations, academic templates, notes
- **Writers**: Common phrases, character names, formatting
- **Support Teams**: FAQs, troubleshooting steps, policies

## 🚀 Getting Started

1. Install the extension
2. Click the icon and create your first snippet
3. Set a shortcut (e.g., "sig" for signature)
4. Type your shortcut + space anywhere
5. Watch your text expand instantly!

## 💬 Support

Need help? Have suggestions? Contact us at support@alienhub.example (replace with your real support email)

## 🔐 Permissions Explained

- **storage**: Store your snippets locally
- **activeTab**: Insert snippets into active web page
- **clipboardWrite**: Copy snippets to clipboard
- **scripting**: Enable text expansion in web pages

## 📈 What's New

See the changelog for the latest features and improvements.

---

**Made with ❤️ for productivity enthusiasts**
```

### What's New Template (Changelog)

```markdown
Version 1.0.0 - January 2026
- 🎉 Initial release
- ✨ Core text expansion functionality
- 📁 Full snippet management interface
- 💡 Dynamic placeholders (date, time, variables, cursor)
- ⚙️ Configurable settings and trigger modes
- 📊 Usage statistics
- 🔄 Import/export snippets
```

---

## 🔍 Pre-Launch Checklist

### Code Quality
- [ ] All features tested locally
- [ ] No console errors
- [ ] Manifest valid (run validation script)
- [ ] All permissions justified in description
- [ ] Privacy policy URL active and accurate

### Assets
- [ ] Icons (16×16, 48×48, 128×128)
- [ ] Screenshots (5 high-quality images)
- [ ] Promotional images (Chrome: 440×280, Firefox optional)
- [ ] Demo video (optional but recommended)

### Documentation
- [ ] Clear description of features
- [ ] Permissions explained
- [ ] Privacy policy published
- [ ] Support email/link provided
- [ ] What's New / Changelog

### Legal
- [ ] License decided (MIT recommended)
- [ ] Privacy policy compliant with GDPR/CCPA
- [ ] No copyrighted content without permission
- [ ] Trademark search completed for name

---

## 🎯 Marketing Tips

### After Publishing

1. **Landing Page**: Create a simple website explaining the extension
2. **Social Media**: Announce launch on Twitter, LinkedIn, Reddit (r/productivity, r/chrome)
3. **Product Hunt**: Launch on Product Hunt for visibility
4. **Blog Post**: Write about why you built it
5. **Demo Video**: Create a 1-2 minute YouTube video
6. **Feedback**: Ask early users for reviews

### Growth Strategies

1. **Respond to reviews** within 24-48 hours
2. **Regular updates** show active maintenance
3. **Changelog** keeps users informed
4. **Support** builds trust and loyalty
5. **Unique value prop** - explain what makes you different

---

## 🐛 Common Rejection Reasons

### Chrome Web Store
- Missing or vague privacy policy
- Overly broad permissions not explained
- Poor quality screenshots
- Misleading description
- Single purpose not clear
- Keyword stuffing

### Firefox Add-ons
- Code obfuscation (minified code is OK with source)
- Security vulnerabilities
- Violating user privacy
- Using remote code execution
- Missing source code explanation

### How to Avoid Rejections
1. Be transparent about permissions
2. Provide clear, honest descriptions
3. Include quality screenshots
4. Host a proper privacy policy
5. Test thoroughly before submitting
6. Respond promptly to reviewer questions

---

## 📊 Post-Launch Monitoring

### Metrics to Track
- Install count (daily/weekly/monthly)
- Active users (DAU/MAU)
- Rating and reviews
- Uninstall rate
- Support requests

### Tools
- Chrome Web Store Analytics (built-in)
- Firefox Statistics (built-in)
- Google Analytics (optional, with user consent)
- User feedback surveys

---

## 🔄 Continuous Deployment

### Recommended Update Cadence
- **Bug fixes**: As needed (1-2 days)
- **Minor features**: Every 2-4 weeks
- **Major updates**: Quarterly

### Version Numbering
- **Major.Minor.Patch** (e.g., 1.2.3)
- **Major**: Breaking changes, major features
- **Minor**: New features, enhancements
- **Patch**: Bug fixes, minor tweaks

---

## 📞 Support

For questions about publishing:
- Chrome: [Chrome Web Store Developer Support](https://support.google.com/chrome_webstore/community)
- Firefox: [Firefox Add-ons Developer Support](https://discourse.mozilla.org/c/add-ons/35)

For this extension specifically:
- GitHub Issues: [Your repo]/issues
- Email: support@alienhub.example (replace with your real support email)

---

**Good luck with your launch! 🚀**
- Verify popup/manager/options pages load
- Verify permissions are minimal and justified

## Notes
- This repo currently uses local-only storage; “cloud sync” UI is present but does not sync to a server.
- If you add analytics or remote services later, update the privacy policy accordingly.
