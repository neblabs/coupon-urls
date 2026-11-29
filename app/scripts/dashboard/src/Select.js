import React, { Component, Fragment, useLayoutEffect } from 'react';
import { connect } from "react-redux";
import { Listbox, Transition } from '@headlessui/react';

const nativeFocus = HTMLElement.prototype.focus;
const nativeScrollIntoView = Element.prototype.scrollIntoView;

function MenuPositionTrigger({ open, optionsCount, onUpdate }) {
    useLayoutEffect(() => {
        if (open) {
            onUpdate();
        }
    }, [open, optionsCount, onUpdate]);

    return null;
}

class Select extends Component
{
    wrapperRef = React.createRef();
    guardedMenus = new WeakSet();
    menuObserver = null;

    allowKeyboardScroll = false;
    userScrollUntil = 0;
    isScrollbarDragging = false;
    lastAllowedScrollTop = 0;
    keyboardScrollTimer = null;

    static mapStateToProps(state, props) {
        return props;
    }

    componentDidMount() {
        if (this.wrapperRef.current && typeof MutationObserver !== 'undefined') {
            this.menuObserver = new MutationObserver(() => {
                this.handleMenuOpen();
            });
            this.menuObserver.observe(this.wrapperRef.current, {
                childList: true,
                subtree: true,
            });
        }
        window.addEventListener('mouseup', this.handleWindowMouseUp);
    }

    componentWillUnmount() {
        this.menuObserver?.disconnect();
        window.removeEventListener('mouseup', this.handleWindowMouseUp);
        clearTimeout(this.keyboardScrollTimer);
    }

    markUserScrollAllowed(durationMs = 300) {
        this.userScrollUntil = Math.max(this.userScrollUntil, Date.now() + durationMs);
    }

    isUserScrollAllowed() {
        return this.isScrollbarDragging || this.allowKeyboardScroll || Date.now() <= this.userScrollUntil;
    }

    handleWindowMouseUp = () => {
        if (this.isScrollbarDragging) {
            this.isScrollbarDragging = false;
            this.markUserScrollAllowed(150);
        }
    };

    handleMenuOpen = () => {
        const menuEl = this.wrapperRef.current?.querySelector('[role="listbox"]');
        if (!menuEl) {
            return;
        }

        const isNewMenu = !this.guardedMenus.has(menuEl);
        if (isNewMenu) {
            this.guardedMenus.add(menuEl);
            this.allowKeyboardScroll = false;
            this.userScrollUntil = 0;
            this.isScrollbarDragging = false;
            this.lastAllowedScrollTop = 0;
            this.attachScrollLock(menuEl);
        }

        this.guardOptions(menuEl);
        this.positionMenu(menuEl);

        if (isNewMenu) {
            menuEl.scrollTop = 0;
        }
    };

    positionMenu = (menuElArg) => {
        const wrapperEl = this.wrapperRef.current;
        const menuEl = menuElArg || wrapperEl?.querySelector('[role="listbox"]');
        if (!wrapperEl || !menuEl) {
            return;
        }

        const prevScrollTop = menuEl.scrollTop;
        const rect = wrapperEl.getBoundingClientRect();
        const canvasEl = document.getElementById('coupon_urls');
        const adminBar = document.getElementById('wpadminbar');

        const topBoundary = adminBar ? adminBar.getBoundingClientRect().bottom : 0;
        const bottomBoundary = canvasEl
            ? Math.min(window.innerHeight, canvasEl.getBoundingClientRect().bottom)
            : window.innerHeight;

        const edgePadding = 8;

        const spaceBelow = Math.max(0, bottomBoundary - rect.top - edgePadding);
        const spaceAbove = Math.max(0, rect.bottom - topBoundary - edgePadding);

        menuEl.style.maxHeight = '';
        const naturalMenuHeight = menuEl.scrollHeight;
        const cssMaxHeight = parseFloat(getComputedStyle(menuEl).maxHeight);
        const desiredMenuHeight = Number.isFinite(cssMaxHeight)
            ? Math.min(naturalMenuHeight, cssMaxHeight)
            : naturalMenuHeight;

        const openOnTop = spaceBelow < desiredMenuHeight && spaceAbove > spaceBelow;

        if (openOnTop) {
            menuEl.style.top = 'auto';
            menuEl.style.bottom = '0px';
            menuEl.style.maxHeight = `${Math.min(desiredMenuHeight, spaceAbove)}px`;
        } else {
            menuEl.style.bottom = 'auto';
            menuEl.style.top = '0px';
            menuEl.style.maxHeight = `${Math.min(desiredMenuHeight, spaceBelow)}px`;
        }

        const maxScrollTop = Math.max(0, menuEl.scrollHeight - menuEl.clientHeight);
        const restored = Math.min(prevScrollTop, maxScrollTop);
        menuEl.scrollTop = restored;
        this.lastAllowedScrollTop = restored;
    };

    guardOptions(menuEl) {
        menuEl.focus = (focusOptions) => {
            nativeFocus.call(
                menuEl,
                this.allowKeyboardScroll ? focusOptions : { ...(focusOptions || {}), preventScroll: true }
            );
        };

        menuEl.querySelectorAll('[role="option"]').forEach((opt) => {
            opt.scrollIntoView = (...args) => {
                if (this.allowKeyboardScroll) {
                    return nativeScrollIntoView.apply(opt, args);
                }
            };
            opt.focus = (focusOptions) => {
                nativeFocus.call(
                    opt,
                    this.allowKeyboardScroll ? focusOptions : { ...(focusOptions || {}), preventScroll: true }
                );
            };
        });
    }

    attachScrollLock(menuEl) {
        menuEl.addEventListener('wheel', () => {
            this.markUserScrollAllowed(400);
        }, { passive: true });

        menuEl.addEventListener('touchstart', () => {
            this.markUserScrollAllowed(400);
        }, { passive: true });

        menuEl.addEventListener('touchmove', () => {
            this.markUserScrollAllowed(400);
        }, { passive: true });

        menuEl.addEventListener('mousedown', (event) => {
            if (event.target === menuEl) {
                this.isScrollbarDragging = true;
                this.markUserScrollAllowed(300);
            }
        });

        menuEl.addEventListener('scroll', () => {
            if (this.isUserScrollAllowed()) {
                this.lastAllowedScrollTop = menuEl.scrollTop;
            } else if (menuEl.scrollTop !== this.lastAllowedScrollTop) {
                menuEl.scrollTop = this.lastAllowedScrollTop;
            }
        });
    }

    handleKeyDownCapture = (event) => {
        const isMenuOpen = Boolean(this.wrapperRef.current?.querySelector('[role="listbox"]'));
        if (!isMenuOpen) {
            return;
        }

        if (
            event.key === 'ArrowDown' ||
            event.key === 'ArrowUp' ||
            event.key === 'Home' ||
            event.key === 'End' ||
            event.key === 'PageUp' ||
            event.key === 'PageDown' ||
            (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey)
        ) {
            this.allowKeyboardScroll = true;
            this.markUserScrollAllowed(150);
            clearTimeout(this.keyboardScrollTimer);
            this.keyboardScrollTimer = setTimeout(() => {
                this.allowKeyboardScroll = false;
            }, 150);
        }
    };

    handlePointerActivityCapture = () => {
        this.allowKeyboardScroll = false;
        clearTimeout(this.keyboardScrollTimer);
    };

    render()
    {
        return (
            <div className="flex flex-col justify-center">
                {this.props.labels?.top ? <div className="px-3 smaller-1 capitalize text-gray-300 mb-1">{this.props.labels?.top}</div> : ''}
                <div
                    ref={this.wrapperRef}
                    onKeyDownCapture={this.handleKeyDownCapture}
                    onPointerMoveCapture={this.handlePointerActivityCapture}
                    onMouseMoveCapture={this.handlePointerActivityCapture}
                    className="relative text-gray-650 flex flex-row space-x-1 items-center"
                >
                    <Listbox value={this.props.getValue()} onChange={this.props.onChange}>
                        {({ open }) => (
                            <Fragment>
                                {this.props.button ? this.props.button(Listbox.Button) : (
                                    <Listbox.Button className={`relative ${this.props.width === 'auto' ? 'w-auto' : 'w-full'} space-x-1 flex flex-row justify-between items-center px-3 h-9 text-left rounded-4 border-px border-gray-200 focus:border-blue-normal focus:outline-none shadow-input cursor-default hover:cursor-pointer text-base select-none whitespace-nowrap`}>
                                        <span>{this.props.options.find((option) => this.props.getValue() === (typeof option.id !== 'undefined' ? option.id : option.value)).name}</span>{this.getButtonIcon()}
                                    </Listbox.Button>
                                )}
                                <Transition appear as={Fragment} beforeEnter={this.handleMenuOpen}>
                                    <Listbox.Options className="absolute left-0 top-0 py-0 overflow-auto text-base bg-white border border-gray-100 rounded-3 py-1 shadow-lg max-h-120 max-w-100 focus:outline-none z-50">
                                        {this.props.options.map(({ id = null, value = null, name, description = '' }) => (
                                            <Listbox.Option
                                                key={id ?? value}
                                                value={value === null ? id : value}
                                                className="mb-0 min-h-9 whitespace-nowrap flex flex-col mx-1 px-2 rounded-4 py-1 hover:cursor-pointer hover:bg-gray-150 select-none"
                                            >
                                                <p className="text-gray-550 text-base">{name}</p>
                                                {description ? <p className="w-full text-gray-400 text-smaller-1">{description}</p> : ''}
                                            </Listbox.Option>
                                        ))}
                                    </Listbox.Options>
                                </Transition>
                                <MenuPositionTrigger
                                    open={open}
                                    optionsCount={this.props.options.length}
                                    onUpdate={this.handleMenuOpen}
                                />
                            </Fragment>
                        )}
                    </Listbox>
                    {this.props.labels?.right ? <div className="smaller-1 text-gray-400">{this.props.labels?.right}</div> : ''}
                </div>
                {this.props.labels?.bottom ? <div className="px-3 smaller-1 text-gray-300 mb-1 mt-1">{this.props.labels?.bottom}</div> : ''}
            </div>
        );
    }

    getButtonIcon()
    {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
        );
    }
}

export default connect(Select.mapStateToProps, {})(Select);
