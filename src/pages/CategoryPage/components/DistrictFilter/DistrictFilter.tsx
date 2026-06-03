import { observer } from 'mobx-react';
import * as React from 'react';

import { SearchInput, Typography } from 'components/common';
import { districtsConfig } from 'config/regionConfig';
import { useCategoryPageStore } from 'store/locals/CategoryPageStore';

import s from './DistrictFilter.module.scss';

const { districts } = districtsConfig;

const ALL_DISTRICTS_LABEL = 'Округ';
const SWIPE_THRESHOLD = 100;
const SWIPE_DAMPING = 0.4;

const DistrictFilter: React.FC = () => {
  const {
    filtersStore: { selectedDistrictId },
  } = useCategoryPageStore();

  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [dragOffset, setDragOffset] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

  const startYRef = React.useRef(0);
  const currentYRef = React.useRef(0);
  const drawerRef = React.useRef<HTMLDivElement>(null);

  const filteredDistricts = React.useMemo(() => {
    if (!searchQuery.trim()) {
      return districts;
    }
    const query = searchQuery.trim().toLowerCase();
    return districts.filter((d) => d.name.toLowerCase().includes(query));
  }, [searchQuery]);

  const selectedDistrict = React.useMemo(
    () => districts.find((d) => d.id === selectedDistrictId.value),
    [selectedDistrictId.value]
  );

  const handleOpen = () => {
    setIsOpen(true);
    setDragOffset(0);
  };

  const handleClose = () => {
    setIsOpen(false);
    setSearchQuery('');
    setDragOffset(0);
  };

  const handleSelect = (districtId: number) => {
    selectedDistrictId.setValue(districtId);
    handleClose();
  };

  const handleClear = () => {
    selectedDistrictId.setValue(undefined);
    handleClose();
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    // Only start dragging from the header area
    startYRef.current = e.touches[0].clientY;
    currentYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    currentYRef.current = e.touches[0].clientY;
    const diff = currentYRef.current - startYRef.current;
    // Only allow dragging down (positive diff), с damping для плавности
    if (diff > 0) {
      setDragOffset(diff * SWIPE_DAMPING);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    if (dragOffset > SWIPE_THRESHOLD) {
      handleClose();
    } else {
      setDragOffset(0);
    }
  };

  // Mouse handlers for desktop drag
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    startYRef.current = e.clientY;
    currentYRef.current = e.clientY;
    setIsDragging(true);
  };

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    currentYRef.current = e.clientY;
    const diff = currentYRef.current - startYRef.current;
    // Only allow dragging down (positive diff), с damping для плавности
    if (diff > 0) {
      setDragOffset(diff * SWIPE_DAMPING);
    }
  }, [isDragging]);

  const handleMouseUp = React.useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);

    if (dragOffset > SWIPE_THRESHOLD) {
      handleClose();
    } else {
      setDragOffset(0);
    }
  }, [isDragging, dragOffset, handleClose]);

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const drawerStyle: React.CSSProperties = {
    transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
    opacity: dragOffset > 0 ? Math.max(0, 1 - dragOffset / 400) : undefined,
  };

  return (
    <>
      <button
        className={s.button}
        onClick={handleOpen}
        type="button"
      >
        <Typography>
          <span className={s.button__title}>{selectedDistrict?.name ?? ALL_DISTRICTS_LABEL}</span>
          {selectedDistrict && (
            <span className={s.button__clear} onClick={(e) => { e.stopPropagation(); handleClear(); }} />
          )}
        </Typography>  
      </button>

      {isOpen && (
        <div className={s.overlay} onClick={handleOverlayClick}>
          <div
            ref={drawerRef}
            className={s.drawer}
            style={drawerStyle}
          >
            <div
              className={s.drawer__handle}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={handleMouseDown}
            />
            {/* <div className={s.drawer__header}>
              <span className={s.drawer__title}>Городской округ</span>
              <button className={s.drawer__close} onClick={handleClose} type="button" />
            </div> */}
            <div className={s.drawer__body}>
              <SearchInput
                placeholder="Поиск округа"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className={s.list}>
                {filteredDistricts.map((district) => (
                  <button
                    key={district.id}
                    className={s.list__item}
                    onClick={() => handleSelect(district.id)}
                    type="button"
                  >
                    {district.name}
                  </button>
                ))}
                {filteredDistricts.length === 0 && (
                  <div className={s.list__empty}>Ничего не найдено</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default observer(DistrictFilter);
