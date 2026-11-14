import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioPlayButton, ChildButton, EmptyState, ExerciseProgress, HintPanel, PictureOptionCard, StarReward, SuccessFeedback } from "@/components/ui";
import type { AudioButtonState } from "@/components/ui";

afterEach(cleanup);

describe("shared UI", () => {
  it("restores audio focus after temporary loading without overriding another focused control", () => {
    const content = (state: AudioButtonState) => <><AudioPlayButton state={state} onClick={() => {}} /><button>返回</button></>;
    const { rerender } = render(content('idle'));
    const play = screen.getByRole('button', { name: '播放音频' }); play.focus(); fireEvent.click(play);
    rerender(content('loading')); play.blur();
    rerender(content('playing')); expect(screen.getByRole('button', { name: '暂停音频' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: '暂停音频' })); rerender(content('loading'));
    screen.getByRole('button', { name: '返回' }).focus(); rerender(content('error'));
    expect(screen.getByRole('button', { name: '返回' })).toHaveFocus();
  });
  it("honors disabled and loading button states", () => {
    const onClick = vi.fn();
    const { rerender } = render(<ChildButton onClick={onClick}>开始</ChildButton>);
    fireEvent.click(screen.getByRole("button", { name: "开始" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<ChildButton loading onClick={onClick}>开始</ChildButton>);
    expect(screen.getByRole("button", { name: "开始" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "开始" })).toHaveAttribute("aria-busy", "true");
    fireEvent.click(screen.getByRole("button", { name: "开始" }));
    rerender(<ChildButton disabled onClick={onClick}>开始</ChildButton>);
    fireEvent.click(screen.getByRole("button", { name: "开始" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each<[AudioButtonState, string, boolean]>([
    ["idle", "播放音频", false], ["loading", "音频加载中", true],
    ["playing", "暂停音频", false], ["paused", "继续播放音频", false],
    ["ended", "重播音频", false], ["error", "重试播放音频", false],
    ["missing", "音频资源缺失", true],
  ])("exposes audio state %s", (state, label, disabled) => {
    const onClick = vi.fn();
    render(<AudioPlayButton state={state} onClick={onClick} />);
    const button = screen.getByRole("button", { name: label });
    if (disabled) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(disabled ? 0 : 1);
  });

  it("clamps invalid progress values and negative rewards", () => {
    const { rerender } = render(<ExerciseProgress current={9} total={5} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    rerender(<ExerciseProgress current={Number.NaN} total={-1} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    rerender(<StarReward count={-3} />);
    expect(screen.getByLabelText("获得 0 颗星星")).toBeInTheDocument();
  });

  it("allows a parent to disable reward motion without delaying the reward", () => {
    const { rerender } = render(<StarReward count={2} motionEnabled={false} />);
    expect(screen.getByLabelText("获得 2 颗星星")).toHaveAttribute("data-motion", "off");
    rerender(<StarReward count={2} motionEnabled />);
    expect(screen.getByLabelText("获得 2 颗星星")).toHaveAttribute("data-motion", "on");
  });

  it("provides a decorative illustration by default", () => {
    const { container } = render(<EmptyState title="还没有记录" />);
    expect(container.querySelector("img[alt='']")).toBeInTheDocument();
  });

  it("exposes selected picture and activates it from a button", () => {
    const onClick = vi.fn();
    render(<PictureOptionCard label="小猫" imageSrc="/test-cat.png" selected onClick={onClick} />);
    const option = screen.getByRole("button", { name: "小猫" });
    expect(option).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: "小猫" })).toBeInTheDocument();
    fireEvent.click(option);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("presents audio state and delegates actions", () => {
    const onClick = vi.fn();
    const { rerender } = render(<AudioPlayButton state="playing" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "暂停音频" }));
    expect(onClick).toHaveBeenCalledOnce();
    rerender(<AudioPlayButton state="missing" onClick={onClick} />);
    expect(screen.getByRole("button", { name: "音频资源缺失" })).toBeDisabled();
  });

  it("exposes progress and accessible feedback", () => {
    render(<><ExerciseProgress current={2} total={5} /><SuccessFeedback>做得好</SuccessFeedback><StarReward count={3} /><HintPanel title="提示">再看看</HintPanel></>);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByRole("status")).toHaveTextContent("做得好");
    expect(screen.getByLabelText("获得 3 颗星星")).toBeInTheDocument();
    expect(screen.getByText("再看看")).toBeInTheDocument();
  });

  it("renders an empty message and caller-provided action", () => {
    render(<EmptyState illustration={<svg aria-hidden="true" />} title="还没有记录" action={<button>开始训练</button>} />);
    expect(screen.getByText("还没有记录")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "开始训练" })).toBeInTheDocument();
  });
});
