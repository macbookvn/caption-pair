# Caption Pair

Review the timing of two subtitle tracks side by side. When a translation skips a line or splits it into two, the next matching caption still lines up. Runs locally in a browser without a server or any third-party scripts.

## Try it

Download and extract the project. Keep the three app files together and open **index.html** in a modern browser. Select **Load example** to compare English and Vietnamese captions. The demo has four groups with one split, one missing translation and one timing change.

1. Choose an original UTF-8 SRT and its translation, up to 8 MiB each. Choosing a real file clears the demo.
2. Adjust the allowed timing difference in milliseconds. Use **Only flagged groups** to review exceptions.
3. Export JSON to share a review. It contains **both tracks in full**, file names and timings, including groups hidden by the filter. Keep sensitive reports private.

## Use in a Node.js project

Install from GitHub with Node 20+, Git and npm. There are no runtime dependencies. Run these commands from a project with two SRT files.

```sh
npm install git+https://github.com/macbookvn/caption-pair.git
npx --no-install caption-pair en.srt vi.srt
npx --no-install caption-pair --json --tolerance 300 en.srt vi.srt > review.json
```

The command exits with **0** for aligned tracks, **1** for flags to review and **2** for input errors. In automated checks, keep stderr separate from JSON. The CLI reports only cue IDs, times in milliseconds, flags and counts. The browser export includes full dialogue.

```js
const { parseTrack, compare } = require('caption-pair');
const en = parseTrack('1\n00:00:00,000 --> 00:00:02,000\nWelcome');
const vi = parseTrack('1\n00:00:00,350 --> 00:00:02,000\nXin chào');
console.log(compare(en, vi, 250)[0].flags); // ['timing']
```

`parseTrack(text)` validates the SRT structure of a decoded string. `compare(source, translation, tolerance)` expects parsed tracks and returns every group with its original cues. Do not log those objects if the dialogue is confidential.

## Matching

Numbered cues must have positive durations and be chronological with no overlaps within each track. A cue matches another if their intersection covers at least half of the shorter duration. Matched cues are grouped transitively. Each group is marked as aligned, missing, extra, split, merged or regrouped. A timing flag is added when either outer boundary differs by more than the tolerance. A positive delta means the translation is later.

This is a timing heuristic. It cannot judge translations, detect a wrong speaker or reliably match heavily shifted tracks. Group boundaries can hide gaps inside a split. Synchronize each file first and listen to flagged sections before changing anything.

## Kiểm tra phụ đề song ngữ

Mở **index.html**, chọn **Load example** để thử. Chọn phụ đề gốc ở bên trái và bản dịch bên phải. Bật **Only flagged groups** để xem chỗ thiếu, thừa, tách, ghép hoặc lệch thời gian. Tệp JSON xuất ra có cả nội dung phụ đề. Ứng dụng chạy ngoại tuyến và không gửi tệp lên máy chủ.

## Development

Để dùng trong quy trình kiểm thử, chạy `node cli.js --json en.srt vi.srt`. Báo cáo dòng lệnh bỏ lời thoại. Mã thoát 1 báo có chỗ cần xem lại, mã 2 báo lỗi đầu vào.

Run `node --test test.js test-cli.js` with Node 20 or newer. Tests cover the parser, grouping, missing or split cues and tolerance boundaries. Please report issues with a synthetic sample, the expected flags and browser version. MIT licensed.
