"use client";

import { Flex, HStack, Icon, IconButton, Slider, Text } from "@chakra-ui/react";
import {
  TbPlayerPauseFilled,
  TbPlayerPlayFilled,
  TbRewindBackward5,
  TbRewindForward5,
  TbVolume,
  TbVolume2,
  TbVolume3,
} from "react-icons/tb";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Clip } from "@/lib/schema";

// Slider của Chakra nhận nhãn dạng mảng, mỗi phần tử là nhãn của một nút kéo.
const POSITION_LABEL = ["Vị trí audio"];
const VOLUME_LABEL = ["Âm lượng"];

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Trình phát audio có nút phát, tạm dừng, tua 5 giây, thanh tiến trình và âm lượng.
 * Khi có `clip`, trình phát chỉ phát đoạn audio của một nhóm câu trong file audio chung.
 */
export function AudioPlayer({
  src,
  clip,
  autoPlay = false,
  startAt = 0,
  label,
  onPosition,
}: {
  src: string;
  clip?: Clip;
  autoPlay?: boolean;
  /** Vị trí bắt đầu phát, tính bằng giây. Dùng để phát tiếp bài đang làm dở. */
  startAt?: number;
  label?: ReactNode;
  /** Được gọi khoảng 5 giây một lần và mỗi khi tạm dừng, để lưu vị trí đang phát. */
  onPosition?: (seconds: number) => void;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [paused, setPaused] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [time, setTime] = useState(clip?.start ?? 0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const lastReported = useRef(0);
  const callbacks = useRef({ onPosition });

  useEffect(() => {
    callbacks.current = { onPosition };
  });

  // Khi Next.js ẩn trang bằng Activity, audio vẫn phát tiếp nếu không dừng tay.
  useLayoutEffect(() => {
    const audio = ref.current;
    return () => audio?.pause();
  }, []);

  useEffect(() => {
    if (ref.current) ref.current.volume = volume;
  }, [volume]);

  const from = clip?.start ?? 0;
  const to = clip?.end ?? duration;
  const length = Math.max(0, to - from);

  const play = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    // Vị trí đang nằm ngoài đoạn của nhóm, ví dụ khi đã phát hết đoạn, thì phát lại từ đầu đoạn.
    if (clip && (audio.currentTime < clip.start || audio.currentTime >= clip.end - 0.05)) {
      audio.currentTime = clip.start;
    }
    audio.play().then(
      () => setBlocked(false),
      () => setBlocked(true),
    );
  }, [clip]);

  // Đặt vị trí bắt đầu và tự phát. Việc này chỉ làm một lần, khi audio đã có thông tin độ dài.
  const ready = useRef(false);
  const handleMetadata = (audio: HTMLAudioElement) => {
    if (ready.current) return;
    ready.current = true;
    setDuration(audio.duration);
    const initial = clip ? clip.start : startAt;
    if (initial > 0) audio.currentTime = initial;
    setTime(audio.currentTime);
    if (autoPlay) play();
  };
  const handleMetadataRef = useRef(handleMetadata);
  useEffect(() => {
    handleMetadataRef.current = handleMetadata;
  });

  // Trang render sẵn ở server thì audio có thể tải xong thông tin trước khi React gắn sự kiện.
  useEffect(() => {
    const audio = ref.current;
    if (audio && audio.readyState >= HTMLMediaElement.HAVE_METADATA) handleMetadataRef.current(audio);
  }, []);

  const seek = (seconds: number) => {
    const audio = ref.current;
    if (!audio || !duration) return;
    audio.currentTime = Math.min(Math.max(seconds, from), to);
    setTime(audio.currentTime);
  };

  const report = (seconds: number) => {
    lastReported.current = seconds;
    callbacks.current.onPosition?.(seconds);
  };

  return (
    <Flex minW="0" flex="1" wrap="wrap" align="center" columnGap="3" rowGap="2" fontSize="sm">
      <audio
        ref={ref}
        src={src}
        preload={autoPlay ? "auto" : "metadata"}
        onLoadedMetadata={(e) => handleMetadata(e.currentTarget)}
        onPlay={() => setPaused(false)}
        onPause={(e) => {
          setPaused(true);
          report(e.currentTarget.currentTime);
        }}
        onTimeUpdate={(e) => {
          const audio = e.currentTarget;
          if (clip && audio.currentTime >= clip.end) {
            audio.pause();
            audio.currentTime = clip.end;
          }
          setTime(audio.currentTime);
          if (Math.abs(audio.currentTime - lastReported.current) >= 5) report(audio.currentTime);
        }}
      />
      {label && (
        <Text fontWeight="medium" color="gray.700" whiteSpace="nowrap">
          {label}
        </Text>
      )}
      <Flex
        flex="1"
        minW="0"
        align="center"
        gap="3"
        bg="white"
        borderWidth="1px"
        borderColor="gray.200"
        rounded="full"
        shadow="xs"
        ps="1"
        pe="4"
        py="1"
      >
        <HStack gap="0.5" flexShrink="0">
          <IconButton
            size="sm"
            variant="ghost"
            rounded="full"
            color="gray.600"
            disabled={!duration}
            onClick={() => seek(time - 5)}
            aria-label="Tua lùi 5 giây"
            title="Tua lùi 5 giây"
          >
            <TbRewindBackward5 />
          </IconButton>
          <IconButton
            size="sm"
            rounded="full"
            colorPalette="blue"
            onClick={() => (paused ? play() : ref.current?.pause())}
            aria-label={paused ? "Phát" : "Tạm dừng"}
            title={paused ? "Phát" : "Tạm dừng"}
          >
            {paused ? <TbPlayerPlayFilled /> : <TbPlayerPauseFilled />}
          </IconButton>
          <IconButton
            size="sm"
            variant="ghost"
            rounded="full"
            color="gray.600"
            disabled={!duration}
            onClick={() => seek(time + 5)}
            aria-label="Tua tới 5 giây"
            title="Tua tới 5 giây"
          >
            <TbRewindForward5 />
          </IconButton>
        </HStack>
        <Text fontFamily="mono" fontSize="xs" fontVariantNumeric="tabular-nums" color="gray.600" flexShrink="0">
          {formatTime(time - from)}
        </Text>
        <Slider.Root
          flex="1"
          minW="12"
          size="sm"
          colorPalette="blue"
          min={0}
          max={length || 1}
          step={0.1}
          value={[Math.min(Math.max(time - from, 0), length)]}
          disabled={!duration}
          onValueChange={(e) => seek(from + e.value[0])}
          aria-label={POSITION_LABEL}
        >
          <Slider.Control>
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumbs />
          </Slider.Control>
        </Slider.Root>
        <Text fontFamily="mono" fontSize="xs" fontVariantNumeric="tabular-nums" color="gray.400" flexShrink="0">
          {formatTime(length)}
        </Text>
        <HStack gap="1.5" flexShrink="0" color="gray.500" display={{ base: "none", sm: "flex" }}>
          <Icon size="sm">{volume === 0 ? <TbVolume3 /> : volume < 0.5 ? <TbVolume2 /> : <TbVolume />}</Icon>
          <Slider.Root
            w="16"
            size="sm"
            colorPalette="gray"
            min={0}
            max={1}
            step={0.05}
            value={[volume]}
            onValueChange={(e) => setVolume(e.value[0])}
            aria-label={VOLUME_LABEL}
          >
            <Slider.Control>
              <Slider.Track>
                <Slider.Range />
              </Slider.Track>
              <Slider.Thumbs />
            </Slider.Control>
          </Slider.Root>
        </HStack>
      </Flex>
      {blocked && paused && <Text color="orange.700">Trình duyệt chặn tự phát. Bấm nút phát để nghe.</Text>}
    </Flex>
  );
}
