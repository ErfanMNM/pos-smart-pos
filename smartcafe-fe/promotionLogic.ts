
import { OrderItem, MenuItem, Promotion, DiscountUnit, Customer } from './types';

export interface CartCalculation {
    subtotal: number;
    discount: number;
    finalTotal: number;
    appliedPromotions: string[];
}

export const calculateCartTotal = (
    cartItems: OrderItem[],
    menuItems: MenuItem[],
    promotions: Promotion[],
    customer?: Customer // Optional customer context
): CartCalculation => {
    let subtotal = 0;
    let discount = 0;
    const appliedPromotions: string[] = [];

    // 1. Calculate Initial Subtotal
    cartItems.forEach(item => {
        subtotal += item.price * item.quantity;
    });

    // 2. Filter & Sort Promotions (The Engine)
    const now = new Date();
    const currentTime = now.getTime();
    const currentDay = now.getDay(); // 0-6
    const currentHour = now.getHours() + ':' + now.getMinutes().toString().padStart(2, '0');

    const eligiblePromotions = promotions.filter(promo => {
        // 2.1 Active Check
        if (!promo.isActive) return false;

        // 2.2 Date Range Check
        if (currentTime < promo.schedule.startDate || currentTime > promo.schedule.endDate) return false;

        // 2.3 Days of Week Check (Empty = All days)
        if (promo.schedule.daysOfWeek.length > 0 && !promo.schedule.daysOfWeek.includes(currentDay)) return false;

        // 2.4 Time Check
        if (currentHour < promo.schedule.startHour || currentHour > promo.schedule.endHour) return false;

        // 2.5 Audience Check
        if (!promo.audience.includes('ALL')) {
            if (!customer) return false; // Guest cannot use member promos
            if (promo.audience.includes('VIP') && customer.type !== 'VIP') return false;
            if (promo.audience.includes('MEMBER') && !customer.type) return false;
        }

        // 2.6 Min Bill Condition
        if (promo.conditions.minBillValue && subtotal < promo.conditions.minBillValue) return false;

        return true;
    });

    // Sort by Priority (Descending: High number first)
    eligiblePromotions.sort((a, b) => b.priority - a.priority);

    // 3. Apply Promotions

    // Expand cart items into individual units for easier logic
    let availableItems: { item: OrderItem, price: number, category: string, itemId: string, used: boolean }[] = [];
    cartItems.forEach(item => {
        const menuItem = menuItems.find(m => m.id === item.itemId);
        if (menuItem) {
            for (let i = 0; i < item.quantity; i++) {
                availableItems.push({
                    item: item,
                    price: item.price, // Note: using item.price (which includes size/topping)
                    category: menuItem.category,
                    itemId: item.itemId,
                    used: false
                });
            }
        }
    });

    eligiblePromotions.forEach(promo => {
        let promoDiscount = 0;
        let applied = false;

        // --- LOGIC: BUY_X_GET_Y (Generalized B1G1 / Buy 3 Get 1) ---
        if (promo.type === 'BUY_X_GET_Y' && promo.benefitConfig) {
            const { buyQuantity, getQuantity, discountPercent, buyItemId, getItemId } = promo.benefitConfig;
            const targetCategory = promo.conditions.targetCategory;

            while (true) {
                // 1. Try to fulfill "Buy" Requirement
                const currentBuyItems: typeof availableItems = [];

                for (const item of availableItems) {
                    if (!item.used && currentBuyItems.length < buyQuantity) {
                        const matchesBuy = buyItemId
                            ? item.itemId === buyItemId
                            : targetCategory
                                ? item.category === targetCategory
                                : true;

                        if (matchesBuy) {
                            currentBuyItems.push(item);
                        }
                    }
                }

                if (currentBuyItems.length < buyQuantity) {
                    break;
                }

                // Temporarily mark buy items as used
                currentBuyItems.forEach(i => i.used = true);

                // 2. Try to fulfill "Get" Requirement
                const currentGetItems: typeof availableItems = [];
                for (const item of availableItems) {
                    if (!item.used && currentGetItems.length < getQuantity) {
                        const matchesGet = getItemId
                            ? item.itemId === getItemId
                            : targetCategory
                                ? item.category === targetCategory
                                : true;

                        if (matchesGet) {
                            currentGetItems.push(item);
                        }
                    }
                }

                if (currentGetItems.length < getQuantity) {
                    // Not enough items, revert and break
                    currentBuyItems.forEach(i => i.used = false);
                    break;
                }

                // 3. Apply Discount to "Get" Items
                currentGetItems.forEach(item => {
                    item.used = true;
                    const amount = item.price * (discountPercent / 100);
                    promoDiscount += amount;
                });

                applied = true;
            }
        }

        // --- LOGIC: COMBO_FIXED (Specific Item A + Item B = Fixed Price) ---
        else if (promo.type === 'COMBO_FIXED' && promo.comboConfig) {
            const requiredIds = promo.comboConfig.items;
            // Loop to find as many full sets as possible
            while (true) {
                const currentComboItemsIndices: number[] = [];
                let foundAll = true;

                for (const reqId of requiredIds) {
                    const foundIndex = availableItems.findIndex(i => !i.used && i.itemId === reqId);
                    if (foundIndex !== -1) {
                        currentComboItemsIndices.push(foundIndex);
                    } else {
                        foundAll = false;
                        break;
                    }
                }

                if (foundAll) {
                    // Found a set! Mark used and calculate discount
                    let originalComboPrice = 0;
                    currentComboItemsIndices.forEach(idx => {
                        availableItems[idx].used = true;
                        originalComboPrice += availableItems[idx].price;
                    });

                    // Discount = Original Price - Fixed Combo Price
                    promoDiscount += (originalComboPrice - promo.comboConfig.fixedPrice);
                    applied = true;
                } else {
                    break; // Stop looking for combos
                }
            }
        }

        // --- LOGIC: DISCOUNT_BILL (Percent or Fixed) ---
        else if (promo.type === 'DISCOUNT_BILL') {
            // Bill discount applies to the Total, not specific items.
            // However, we usually apply it after other promos or on the subtotal.
            // Let's apply on the remaining subtotal? Or original?
            // Standard: Apply on original subtotal but capped.

            if (promo.discountUnit === 'PERCENT') {
                let amount = subtotal * (promo.discountValue / 100);
                // Max Amount Cap
                if (promo.limits.maxDiscountAmount && amount > promo.limits.maxDiscountAmount) {
                    amount = promo.limits.maxDiscountAmount;
                }
                // 50% Cap (Vietnam Law) - Global Safety Check
                if (amount > subtotal * 0.5) {
                    amount = subtotal * 0.5;
                }
                promoDiscount += amount;
            } else {
                promoDiscount += promo.discountValue;
            }
            applied = true;
        }

        if (applied && promoDiscount > 0) {
            discount += promoDiscount;
            appliedPromotions.push(promo.name);
        }
    });

    // Final Safety Check
    if (discount > subtotal) discount = subtotal;

    return {
        subtotal,
        discount,
        finalTotal: subtotal - discount,
        appliedPromotions
    };
};
