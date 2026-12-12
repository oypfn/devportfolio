# Form Repair Route

Compare two ways of presenting exactly the same validation failures in a local return form. The side panel reads focus, links and field attributes from the running page.

![Form Repair Route: measured comparison of the generic banner and linked error summary](media/demo.jpg)

## Run

From this directory, serve the demo with Python 3 and open <http://localhost:8000/>:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

1. Choose **Generic banner**, focus **Submit demo** and press Enter. The sample has three invalid fields; the banner offers no field links and focus remains on the submit button.
2. Choose **Linked error summary** and submit the same sample. Focus moves to the heading above three links. Press Tab, then Enter to focus the first invalid field.
3. Enter `orders@example.com` and `ORD-0043`, then resubmit before choosing a reason. The new summary links to only the remaining field; the reference field keeps its original hint. Choose a reason and submit again to see the local success message.

Both patterns use the same validation rules and do not send a request. The demo uses fictional values and simple sample rules, not a production email validator or a complete accessibility audit. Different assistive technologies may announce these changes differently; the trace reports DOM state, not announcements.

## Tests

```sh
node --test tests/*.test.mjs
```

Tests cover complete input, all fields invalid, partial correction, whitespace, malformed input, unsupported reason values and stable field order. The app uses plain JavaScript with no dependencies.

For production guidance, see the [GOV.UK Design System error summary](https://design-system.service.gov.uk/components/error-summary/). This independent demo compares the interaction patterns; it does not use or replicate the GOV.UK component.
