import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Pause,
  Play,
} from "lucide-react";

import { useMyGmCareerPath } from "../../../hooks/useMyGmCareerPath";
import type {
  MyGmNewsItem,
  NewsWrestler,
} from "../../../types/news/news.types";
import CareerSetupArtwork from "../../career-setup/CareerSetupArtwork";
import { getNewsPresentation } from "./newsPresentation";

import "./NewsCarousel.scss";

interface NewsCarouselProps {
  careerId: string;
  items: MyGmNewsItem[];
}

// STYLE-GUIDE §10: 7 s per story, no progress bar, pauses on hover, focus or hold.
const AUTOPLAY_DELAY = 7000;
const SWIPE_DISTANCE = 50;

function isRivalry(item: MyGmNewsItem) {
  return (
    item.event_type === "rivalry_started" || item.event_type === "rivalry_ended"
  );
}

// Photo groups: championships show the champions together; rivalries show one group per side.
function storyGroups(item: MyGmNewsItem): NewsWrestler[][] {
  if (
    item.event_type === "rivalry_started" ||
    item.event_type === "rivalry_ended"
  ) {
    const members = item.data.members;
    return [1, 2]
      .map((side) =>
        members.filter((member) => member.side === side).slice(0, 2),
      )
      .filter((group) => group.length > 0);
  }
  return [getNewsPresentation(item).people.slice(0, 2)];
}

function StoryPhotos({ item }: { item: MyGmNewsItem }) {
  return (
    <div className="news-story__photos" aria-hidden="true">
      {storyGroups(item).map((group, index) => (
        <div
          key={index}
          className={`news-story__ph${group.length > 1 ? " is-duo" : ""}`}
        >
          {group.map((person) => (
            <CareerSetupArtwork
              key={person.id}
              src={person.image_url}
              fallback={null}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function NewsCarousel(props: NewsCarouselProps) {
  // The play/pause choice survives filter changes; the position starts again for each feed.
  const [autoplayRequested, setAutoplayRequested] = useState<boolean | null>(
    null,
  );
  const feedKey = JSON.stringify([
    props.careerId,
    props.items.map((item) => item.id),
  ]);
  return (
    <NewsCarouselFeed
      key={feedKey}
      {...props}
      autoplayRequested={autoplayRequested}
      onAutoplayChange={setAutoplayRequested}
    />
  );
}

interface NewsCarouselFeedProps extends NewsCarouselProps {
  autoplayRequested: boolean | null;
  onAutoplayChange: (enabled: boolean) => void;
}

function NewsCarouselFeed({
  items,
  autoplayRequested,
  onAutoplayChange,
}: NewsCarouselFeedProps) {
  const careerPath = useMyGmCareerPath();
  const instructionsId = useId();
  const storyId = useId();
  const carouselRef = useRef<HTMLElement>(null);
  const queueRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);

  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);

  const count = items.length;
  const current = count > 0 ? Math.min(index, count - 1) : 0;
  const autoplayEnabled = count > 1 && (autoplayRequested ?? !reduceMotion);
  const rotating =
    autoplayEnabled && visible && pageVisible && !hovered && !focused && !held;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreference = () => setReduceMotion(preference.matches);
    const onVisibility = () => setPageVisible(!document.hidden);
    preference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", onVisibility);
    const observer = new IntersectionObserver(
      (entries) =>
        setVisible(
          entries.some(
            (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.25,
          ),
        ),
      { threshold: [0, 0.25] },
    );
    if (carouselRef.current) observer.observe(carouselRef.current);
    return () => {
      preference.removeEventListener("change", onPreference);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(
      () => setIndex((value) => (value + 1) % count),
      AUTOPLAY_DELAY,
    );
    return () => window.clearTimeout(timer);
  }, [rotating, current, count]);

  // Keep the current story visible in the queue without moving the page
  useEffect(() => {
    const queue = queueRef.current;
    const button = queue?.children.item(current);
    if (!queue || !(button instanceof HTMLElement)) return;
    const horizontal = queue.scrollWidth > queue.clientWidth;
    queue.scrollTo({
      left: horizontal ? button.offsetLeft - queue.offsetLeft - 4 : 0,
      top: horizontal ? 0 : button.offsetTop - queue.offsetTop - 4,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }, [current, reduceMotion]);

  const go = (next: number) => setIndex((next + count) % count);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (count < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(current - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(current + 1);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse") return;
    swipeStart.current = event.clientX;
    setHeld(true);
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    if (swipeStart.current === null) return;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    setHeld(false);
    if (count > 1 && Math.abs(distance) > SWIPE_DISTANCE)
      go(current + (distance < 0 ? 1 : -1));
  }

  if (count === 0) {
    return (
      <div className="news-carousel__empty">
        <Newspaper size={30} aria-hidden="true" />
        <div>
          <h3>Your stories start in the ring.</h3>
          <p>
            Championship and rivalry updates will appear as your career
            develops.
          </p>
        </div>
      </div>
    );
  }

  const item = items[current];
  const news = getNewsPresentation(item);
  const rivalry = isRivalry(item);

  return (
    <section
      ref={carouselRef}
      className="news-carousel"
      aria-roledescription="carousel"
      aria-label="Career news"
      aria-describedby={instructionsId}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) =>
        setFocused(
          !(
            event.target instanceof Element &&
            event.target.closest("[data-news-playback]")
          ),
        )
      }
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <p className="news-carousel__sr" id={instructionsId}>
        {count > 1
          ? "Use the left and right arrow keys or swipe to browse news. Stories advance every seven seconds and pause while you interact."
          : "Your latest career news."}
      </p>

      <article
        id={storyId}
        className={`news-story${rivalry ? " is-vs" : ""}`}
        aria-roledescription="slide"
        aria-label={`${current + 1} of ${count}`}
        tabIndex={count > 1 ? 0 : undefined}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
          setHeld(false);
        }}
      >
        <StoryPhotos key={`photos:${item.id}`} item={item} />
        {rivalry && <span className="news-story__vs" aria-hidden="true" />}

        <div
          key={`copy:${item.id}`}
          className="news-story__copy"
          aria-live={rotating ? "off" : "polite"}
        >
          <span
            className={`news-story__pill${news.category.startsWith("New") ? " is-hot" : ""}`}
          >
            {news.category}
          </span>
          <span className="news-story__kick">{news.periodLabel}</span>
          <h3>{news.title}</h3>
          {news.championship?.image_url && (
            <span className="news-story__belt">
              <CareerSetupArtwork
                src={news.championship.image_url}
                fallback={null}
              />
            </span>
          )}
          <p>{news.description}</p>
          {news.eventId && (
            <Link
              className="news-story__link"
              to={`${careerPath}/history/${news.eventId}`}
            >
              View show ›
            </Link>
          )}
        </div>

        {count > 1 && (
          <div className="news-story__nav">
            <button
              type="button"
              data-news-playback
              aria-label={
                autoplayEnabled ? "Pause automatic news" : "Play automatic news"
              }
              onClick={() => onAutoplayChange(!autoplayEnabled)}
            >
              {autoplayEnabled ? (
                <Pause size={15} aria-hidden="true" />
              ) : (
                <Play size={15} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label="Previous story"
              aria-controls={storyId}
              onClick={() => go(current - 1)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span>
              {current + 1} / {count}
            </span>
            <button
              type="button"
              aria-label="Next story"
              aria-controls={storyId}
              onClick={() => go(current + 1)}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </article>

      {count > 1 && (
        <div
          ref={queueRef}
          className="news-carousel__queue"
          role="group"
          aria-label="Choose a story"
        >
          {items.map((entry, position) => {
            const entryNews = getNewsPresentation(entry);
            const face = storyGroups(entry)[0]?.find(
              (person) => person.image_url,
            );
            return (
              <button
                key={entry.id}
                type="button"
                className="news-carousel__q"
                aria-current={position === current ? "true" : undefined}
                aria-controls={storyId}
                onClick={() => go(position)}
              >
                <span className="news-carousel__thumb" aria-hidden="true">
                  {face && (
                    <CareerSetupArtwork src={face.image_url} fallback={null} />
                  )}
                </span>
                <span>
                  <small>{entryNews.periodLabel}</small>
                  <b>{entryNews.title}</b>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
