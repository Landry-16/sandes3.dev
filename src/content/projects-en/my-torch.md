---
summary: A neural network written from scratch with numpy that tells whether a chess position is check, checkmate or neither.
role: Network, training and benchmarks
coverAlt: "my_torch diagram: a chess position encoded as 781 inputs, the network, the three classes, and the C++ generator writing the .nn file read by the Python analyzer"
galleryAlts:
  - "Confusion matrix of the large network on the test set"
  - "Training curves of the small, medium and large networks"
---

For each board in FEN notation, the analyzer answers `Nothing`, `Check` or `Checkmate`, with the colour. No machine-learning library: forward pass, gradients and optimizers are written by hand.

## Two modules

- **The generator** (C++17) writes blank networks from a configuration file and checks every setting.
- **The analyzer** (Python and numpy) loads a network, trains it and predicts. The `.nn` format, in JSON, is the contract between the two.

## Key points

- SGD, momentum and Adam, five learning-rate decay schedules, L2, dropout and early stopping.
- The colour is not learned but derived from the rules: the board is flipped when black is to move, which doubles the useful examples.
- Parallel random search of the hyperparameters, and a documented benchmark suite (OpenBLAS, optimizers, network sizes) with its curves.
