# izere car rental

Create a modern, responsive frontend-only car rental website for Rwanda using TypeScript, Tailwind CSS, and shadcn/ui.

Requirements:
- Simple and elegant UI.
- When the site opens, show a language selection modal with two options: Kinyarwanda and English.
- After selecting the language, show a booking form asking:
  * Rental date
  * Return date
- After the user selects dates, display only cars available during that period as a responsive catalog.
- Each car card must contain:
  * Large image
  * Car name
  * Daily rental price
  * Transmission
  * Fuel type
  * Seats
- Clicking a car opens a detailed page/modal with:
  * Multiple images
  * Full specifications
  * Description
  * Features
  * Rental conditions
  * 'Rent Now' button.
- During checkout show a form asking:
  * Full name
  * Phone number (used for login/registration later)
- Display a summary showing that the customer pays only 20% of the rental price as a reservation deposit. Mention that the deposit is non-refundable if the customer does not show up.
- Do not implement backend or payment integration yet. Simulate payment confirmation only.
- Leave clear placeholders/comments for future WhatsApp notification, user registration, availability API and payment integration.
- Use a premium design with hero section, modern cards, smooth animations, rounded corners and mobile-first responsive layout.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6ce65017-bd1b-4746-89d4-8e32fa857dac).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
