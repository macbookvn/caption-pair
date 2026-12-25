# Caption Pair

Review the timing of two subtitle tracks side by side. When a translation skips a line or splits it into two, the next matching caption still lines up. Runs locally in a browser without a server or any third-party scripts.

## Try it

Download and extract the project. Keep the three app files together and open **index.html** in a modern browser. Select **Load example** to compare English and Vietnamese captions. The demo has four groups with one split, one missing translation and one timing change.

1. Choose an original UTF-8 SRT and its translation, up to 8 MiB each. Choosing a real file clears the demo.
2. Adjust the allowed timing difference in milliseconds. Use **Only flagged groups** to review exceptions.
3. Export JSON to share a review. It contains **both tracks in full**, file names and timings, including groups hidden by the filter. Keep sensitive reports private.

## Matching

Numbered cues must have positive durations and be chronological with no overlaps within each track. A cue matches another if their intersection covers at least half of the shorter duration. Matched cues are grouped transitively. Each group is marked as aligned, missing, extra, split, merged or regrouped. A timing flag is added when either outer boundary differs by more than the tolerance. A positive delta means the translation is later.

This is a timing heuristic. It cannot judge translations, detect a wrong speaker or reliably match heavily shifted tracks. Group boundaries can hide gaps inside a split. Synchronize each file first and listen to flagged sections before changing anything.

## Kiểm tra phụ đề song ngữ

Mở **index.html**, chọn **Load example** để thử. Chọn phụ đề gốc ở bên trái và bản dịch bên phải. Bật **Only flagged groups** để xem chỗ thiếu, thừa, tách, ghép hoặc lệch thời gian. Tệp JSON xuất ra có cả nội dung phụ đề. Ứng dụng chạy ngoại tuyến và không gửi tệp lên máy chủ.

## Development

Run `node --test test.js` with Node 20 or newer. Tests cover the parser, grouping, missing or split cues and tolerance boundaries. Please report issues with a synthetic sample, the expected flags and browser version. MIT licensed.
