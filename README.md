# E-scooter riders and self-driving cars

Website of the research project by the Future Mobility Interaction Lab, Kyungsung University, Busan. Plain HTML, CSS and JavaScript, no build step. The 3D ride is in `ride.js` and uses three.js 0.180.0, kept in `vendor/`. A browser without WebGL shows a flat drawing instead, and the ride stands still for people who ask for reduced motion. English and Korean.

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000

## Put it online
Repository Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Results
The page reads one CSV: the `Summary` tab of the response spreadsheet. The averages are calculated there by formulas.

1. In the spreadsheet: File > Share > Publish to web. Choose the `Summary` tab only (not "Entire document") and the CSV format.
2. Paste the link into `SUMMARY_CSV` in `config.js`.

Until there are 30 valid answers the page shows "Data collection in progress". Do not publish the results while the survey is still open: riders who see them may answer differently.

Never commit response files or applicant data to this repository.
