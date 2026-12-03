# Tạo audio giả cho phần Listening của đề mẫu.
# Script đọc transcript và câu hỏi trong file JSON của đề bằng giọng đọc có sẵn của Windows.
# Kết quả là một file audio chung cho cả phần Listening, giống audio thật của đề.
# Dòng bắt đầu bằng "M:" dùng giọng nam. Dòng bắt đầu bằng "W:" dùng giọng nữ.
# Script in ra mốc thời gian (giây) của từng nhóm câu, theo số câu đầu tiên của nhóm.
# Hãy chép các mốc này vào trường "clip" của nhóm tương ứng trong file JSON của đề.
# Cách chạy: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/demo/make_audio.ps1

param([string]$TestId = "demo-01", [string]$FileName = "listening.wav")

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$jsonPath = Join-Path $root "src/data/tests/$TestId.json"
$outPath = Join-Path $root "public/tests/$TestId/$FileName"
$test = Get-Content $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json
$listening = $test.sections | Where-Object { $_.kind -eq "listening" }
if (-not $listening) { throw "The test has no listening section." }

$voices = @{
  M = "Microsoft David Desktop"
  W = "Microsoft Zira Desktop"
  N = "Microsoft David Desktop"
}
$sampleRate = 16000
$bytesPerSecond = $sampleRate * 2
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(
  $sampleRate,
  [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
  [System.Speech.AudioFormat.AudioChannel]::Mono
)

# Lời giới thiệu ngắn ở đầu mỗi part. Đây là lời tự viết, không chép từ đề thật.
$intro = @{
  1 = "Part 1. For each picture, you will hear four statements. Choose the statement that best describes the picture."
  2 = "Part 2. You will hear a question or a statement and three responses. Choose the best response."
  3 = "Part 3. You will hear some conversations. Answer three questions about each conversation."
  4 = "Part 4. You will hear some talks. Answer three questions about each talk."
}

# Toàn bộ audio được ghép vào bộ nhớ dưới dạng PCM 16 bit, rồi mới ghi ra file WAV.
$pcm = New-Object System.IO.MemoryStream

function Add-Speech($builder, $speaker, $text) {
  $builder.StartVoice($voices[$speaker])
  $builder.AppendText($text)
  $builder.EndVoice()
}

function Write-Prompt($builder) {
  $stream = New-Object System.IO.MemoryStream
  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $synth.SetOutputToAudioStream($stream, $format)
  $synth.Speak($builder)
  $synth.Dispose()
  $bytes = $stream.ToArray()
  $pcm.Write($bytes, 0, $bytes.Length)
}

function Write-Line($speaker, $text) {
  $builder = New-Object System.Speech.Synthesis.PromptBuilder
  Add-Speech $builder $speaker $text
  Write-Prompt $builder
}

function Add-Silence([double]$seconds) {
  $count = [int]($seconds * $sampleRate) * 2
  $pcm.Write((New-Object byte[] $count), 0, $count)
}

function Get-Position {
  return [math]::Round($pcm.Length / $bytesPerSecond, 2)
}

$clips = [ordered]@{}
Add-Silence 0.5

foreach ($part in $listening.parts) {
  $partNumber = [int]$part.part
  Write-Line "N" $intro[$partNumber]
  Add-Silence 2

  foreach ($group in $part.groups) {
    $questions = @($group.questions)
    $first = $questions[0].number
    $last = $questions[$questions.Count - 1].number
    $start = Get-Position

    if ($partNumber -eq 1) {
      Write-Line "N" "Number $first. Look at the picture marked number $first in your test book."
    } elseif ($partNumber -eq 2) {
      Write-Line "N" "Number $first."
    } else {
      $kind = if ($partNumber -eq 3) { "conversation" } else { "talk" }
      Write-Line "N" "Questions $first through $last refer to the following $kind."
    }
    Add-Silence 1

    $speaker = "W"
    foreach ($line in ($group.transcript -split "`n")) {
      $text = $line.Trim()
      if ($text -match '^([MWN]):\s*(.*)$') {
        $speaker = $Matches[1]
        $text = $Matches[2]
      }
      $text = $text -replace '^\(([A-D])\)\s*', '$1. '
      if ($text) {
        Write-Line $speaker $text
        Add-Silence 0.7
      }
    }

    # Khoảng lặng để thí sinh chọn đáp án: 5 giây ở Part 1-2, 8 giây sau mỗi câu hỏi ở Part 3-4.
    if ($partNumber -ge 3) {
      foreach ($q in $questions) {
        Add-Silence 1
        Write-Line "N" "Number $($q.number). $($q.prompt)"
        Add-Silence 8
      }
    } else {
      Add-Silence 5
    }

    $clips["$first"] = [ordered]@{ start = $start; end = (Get-Position) }
  }
}

# Ghi file WAV: phần đầu RIFF 44 byte, rồi tới dữ liệu PCM.
$data = $pcm.ToArray()
$ascii = [System.Text.Encoding]::ASCII
$file = [System.IO.File]::Create($outPath)
$writer = New-Object System.IO.BinaryWriter($file)
$writer.Write($ascii.GetBytes("RIFF"))
$writer.Write([int](36 + $data.Length))
$writer.Write($ascii.GetBytes("WAVEfmt "))
$writer.Write([int]16)
$writer.Write([int16]1)
$writer.Write([int16]1)
$writer.Write([int]$sampleRate)
$writer.Write([int]$bytesPerSecond)
$writer.Write([int16]2)
$writer.Write([int16]16)
$writer.Write($ascii.GetBytes("data"))
$writer.Write([int]$data.Length)
$writer.Write($data)
$writer.Close()

Write-Output ("{0}: {1:N1} s, {2:N0} KB" -f $FileName, ($data.Length / $bytesPerSecond), ((Get-Item $outPath).Length / 1KB))
$clips | ConvertTo-Json -Compress
