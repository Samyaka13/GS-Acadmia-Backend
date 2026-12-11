#GS Academia -Mern-Backend

> Backend API for GS Academia application, which is a Edtech Website built on MERN Technologies.



## Links

> #### Full Stack GitHub Repo - [Click Here](https://github.com/Samyaka13/GS-Acadmia)
>
> #### Frontend GitHub Repo - [Click Here](https://github.com/Samyaka13/GS-Acadmia-Frontend)
>
> #### Backend GitHub Repo - [Click Here](https://github.com/Samyaka13/GS-Acadmia-Backend)
>
> #### Frontend Live at - [Click Here](https://gs-acadmia-frontend.vercel.app/)

>
> #### Backend Live at - [Click Here](https://gs-acadmia-backend.onrender.com/)

## Usage

**This is an online learning platform exclusively for SGSITS Indore students and faculty, where instructors can share course materials and students can access them.** 



The Website is live at ( on Vercel ) - [GS Acdemia](https://gs-acadmia-backend.onrender.com/)

- Version - 1.0.0

## Gmail API setup on Render

Use Node.js 22 or newer. The backend sends [Gmail API messages](https://developers.google.com/workspace/gmail/api/guides/sending) over HTTPS. Nodemailer only formats the HTML as MIME in memory. No SMTP settings, Gmail password or custom domain are needed.

1. In [Google Cloud](https://console.cloud.google.com/apis/library/gmail.googleapis.com), create or select a project and enable the Gmail API.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), use [Personal mode](https://support.google.com/cloud/answer/15544987) for a new project where only the creator's Gmail account sends mail. For an existing External project, configure Branding under Google Auth Platform. Under Data Access, add only `https://www.googleapis.com/auth/gmail.send`. If testing, add the sender as a test user under Audience.
3. In **Clients**, create a **Web application** OAuth client. Add `https://developers.google.com/oauthplayground` as an authorized redirect URI. Save the client ID and secret privately.
4. In [Google OAuth Playground](https://developers.google.com/oauthplayground/), open the gear menu, enable **Use your own OAuth credentials**, enter that ID and secret, and choose **Offline** access and **Consent**. Enter the `gmail.send` scope URL from step 2, authorize with the sending Gmail account and exchange the authorization code for tokens. Keep the refresh token.
5. Set these values in the Render backend service's **Environment** settings. For local development, copy `.env.example` to `.env` and fill in the same values. Keep credentials out of the frontend and Git.

| Variable | Value |
| --- | --- |
| `GMAIL_USER` | The Gmail address that granted consent, without a display name |
| `GMAIL_CLIENT_ID` | Web application client ID |
| `GMAIL_CLIENT_SECRET` | Secret for that client |
| `GMAIL_REFRESH_TOKEN` | Refresh token from step 4 |

**For an External app in ongoing use**, set the OAuth app's publishing status to **In production** before generating the final token. Google [expires Gmail refresh tokens after seven days](https://developers.google.com/identity/protocols/oauth2#expiration) for External apps in Testing. If you already generated one in Testing, repeat step 4 after publishing and update Render. The backend refreshes short-lived access tokens automatically.

Keep `SITE_OWNER_EMAIL` as the contact form recipient. Remove the old Resend and SMTP settings, save and redeploy. Request a signup OTP for an unregistered email address you control and check the inbox and the sender's Sent folder. Run `npm test` for offline checks.
