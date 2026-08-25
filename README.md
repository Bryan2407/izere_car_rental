# izere_car_rental
"Full-stack car rental platform with React + TanStack Start frontend and Node.js/Express backend. Includes booking, payments (MTN/Airtel), admin dashboard, and WhatsApp notifications."

## Cloudinary deployment

The published backend must have all of the following environment variables set in Render (or its hosting service):

- `NODE_ENV=production`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

After changing these variables, redeploy the backend. The API returns Cloudinary's absolute HTTPS URL for every uploaded vehicle image; local `/uploads/...` paths are only a development fallback.
