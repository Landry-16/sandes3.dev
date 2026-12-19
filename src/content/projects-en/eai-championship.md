---
summary: "A 21-hour hackathon on trust in AI, run with Meta and CISPA: locating a watermark in images."
role: Watermark track and team setup
coverAlt: "Three validation images, each with the watermarked area highlighted"
---

The Paris stage of the European AI Championship, led by CISPA with PoC Innovation, Meta and Epitech. Three challenges on trust in AI systems: machine unlearning, checking that an API serves the model it claims, and content provenance.

## My track: locating a watermark

- For each image, find the area marked by one of three watermark models (PixelSeal, TrustMark, StegaStamp), as a mask.
- Segmenters trained on real and synthetic data, a segment ranker and post-processing, on the GPUs of the JURECA supercomputer.
- Twenty-one successive versions, each change adopted only on five-fold cross-validation, with written rules against overfitting: the public score never chose between two variants.

## Team setup

- A message board on a GitHub issue to coordinate every member's coding agents, prepared the day before.
- That kit became a reusable repository template, then the better-workflow project.
