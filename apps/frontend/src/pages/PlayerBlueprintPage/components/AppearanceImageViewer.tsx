import { Button, Group, Modal } from "@mantine/core";
import { Maximize2, ZoomIn } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

type ViewerProps = {
  title: string;
  url: string;
  alt: string;
  onClose: () => void;
};

export function AppearanceImageViewer({ title, url, alt, onClose }: ViewerProps) {
  const [zoom, setZoom] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const Icon = zoom ? Maximize2 : ZoomIn;

  useLayoutEffect(() => {
    const node = viewport.current;
    if (!node) return;
    node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
    node.scrollTop = 0;
    node.focus();
  }, [zoom]);

  return (
    <Modal opened onClose={onClose} centered size="min(1050px, 96vw)" title={title}
      withCloseButton={false} classNames={{
        content: "app-surface app-surface--overlay appearance-viewer",
        header: "appearance-viewer-header", title: "appearance-viewer-title"
      }}>
      <Group justify="flex-end" gap="xs" mb="sm">
        <Button className="app-action-button app-action-button--context" variant="default"
          onClick={() => setZoom(value => !value)} leftSection={<Icon size={16} aria-hidden />}>
          {zoom ? "Fit image" : "Zoom in"}
        </Button>
        <Button className="app-action-button app-action-button--context" variant="default" onClick={onClose}>
          Close
        </Button>
      </Group>
      <div ref={viewport} className="appearance-viewport" role="region" aria-label={title} tabIndex={0} data-autofocus>
        <img src={url} alt={alt} data-zoom={zoom} />
      </div>
    </Modal>
  );
}
