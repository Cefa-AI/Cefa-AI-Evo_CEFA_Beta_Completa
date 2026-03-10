/**
 * messageService.js
 *
 * THE CORE FIX: correct Baileys proto formatting for all interactive
 * message types (buttons, lists, carousels) that work on Android, iOS
 * and WhatsApp Web simultaneously.
 *
 * ALSO includes all standard message types (audio, document, location,
 * contact, sticker, reaction) to match Evolution API v2.3.7 feature parity.
 */

const { proto } = require('@whiskeysockets/baileys');

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toJid(number) {
    const clean = String(number).replace(/\D/g, '');
    return clean.endsWith('@s.whatsapp.net') ? clean : `${clean}@s.whatsapp.net`;
}

// ─── sendText ─────────────────────────────────────────────────────────────────
// Body: { number, text }
async function sendText(sock, body) {
    const { number, text } = body;
    if (!number || !text) throw new Error('"number" and "text" are required');
    const jid = toJid(number);
    return await sock.sendMessage(jid, { text: String(text) });
}

// ─── sendButtons ──────────────────────────────────────────────────────────────
// Body: { number, title, description, footer?, thumbnailUrl?, mediaType?, buttons[] }
async function sendButtons(sock, body) {
    const { number, title, description, footer, thumbnailUrl, mediaType, buttons } = body;
    if (!number || !buttons?.length) throw new Error('"number" and "buttons" are required');
    if (buttons.length > 3) throw new Error('WhatsApp allows at most 3 buttons per message');

    const jid = toJid(number);
    const nativeButtons = buttons.map(bt => buildNativeButton(bt));

    let header;
    if (thumbnailUrl) {
        const isVideo = String(mediaType).toLowerCase() === 'video';
        header = proto.Message.InteractiveMessage.Header.create({
            title: title || '',
            hasMediaAttachment: true,
            ...(isVideo
                ? { videoMessage: proto.Message.VideoMessage.create({ url: thumbnailUrl }) }
                : { imageMessage: proto.Message.ImageMessage.create({ url: thumbnailUrl }) }),
        });
    } else {
        header = proto.Message.InteractiveMessage.Header.create({
            title: title || '',
            hasMediaAttachment: false,
        });
    }

    const interactiveMsg = proto.Message.InteractiveMessage.create({
        header,
        body: proto.Message.InteractiveMessage.Body.create({ text: description || '' }),
        footer: proto.Message.InteractiveMessage.Footer.create({ text: footer || '' }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
            buttons: nativeButtons.map(b =>
                proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton.create(b)
            ),
        }),
    });

    return await sock.sendMessage(jid, {
        viewOnce: true,
        interactiveMessage: interactiveMsg,
    });
}

// ─── sendList ─────────────────────────────────────────────────────────────────
// Body: { number, title, description, footer?, buttonText, sections[] }
async function sendList(sock, body) {
    const { number, title, description, footer, buttonText, sections } = body;
    if (!number || !sections?.length) throw new Error('"number" and "sections" are required');

    const jid = toJid(number);
    const listSections = sections.map(sec => ({
        title: sec.title || '',
        rows: (sec.rows || []).map(row => ({
            rowId: String(row.rowId || row.id || ''),
            title: String(row.title || ''),
            description: String(row.description || ''),
        })),
    }));

    return await sock.sendMessage(jid, {
        listMessage: {
            title: title || '',
            description: description || '',
            footerText: footer || '',
            buttonText: buttonText || 'Ver opções',
            listType: proto.Message.ListMessage.ListType.SINGLE_SELECT,
            sections: listSections,
        },
    });
}

// ─── sendCarousel ─────────────────────────────────────────────────────────────
// Body: { number, cards[] }
async function sendCarousel(sock, body) {
    const { number, cards } = body;
    if (!number || !cards?.length) throw new Error('"number" and "cards" are required');

    const jid = toJid(number);
    const carouselCards = cards.map(card => {
        const nativeButtons = (card.buttons || []).map(bt => buildNativeButton(bt));
        return proto.Message.InteractiveMessage.create({
            header: proto.Message.InteractiveMessage.Header.create({
                title: '',
                hasMediaAttachment: true,
                imageMessage: proto.Message.ImageMessage.create({ url: card.header || '' }),
            }),
            body: proto.Message.InteractiveMessage.Body.create({ text: card.body || '' }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text: card.footer || '' }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                buttons: nativeButtons.map(b =>
                    proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton.create(b)
                ),
            }),
        });
    });

    return await sock.sendMessage(jid, {
        viewOnce: true,
        interactiveMessage: proto.Message.InteractiveMessage.create({
            header: proto.Message.InteractiveMessage.Header.create({ title: '', hasMediaAttachment: false }),
            body: proto.Message.InteractiveMessage.Body.create({ text: '' }),
            footer: proto.Message.InteractiveMessage.Footer.create({ text: '' }),
            carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.create({ cards: carouselCards }),
        }),
    });
}

// ─── sendMedia ────────────────────────────────────────────────────────────────
// Body: { number, mediaType ("image"|"video"|"document"), mediaUrl, caption?, buttons?,
//         fileName?, mimetype? }
async function sendMedia(sock, body) {
    const { number, mediaType, mediaUrl, caption, buttons, fileName, mimetype } = body;
    if (!number || !mediaUrl) throw new Error('"number" and "mediaUrl" are required');

    const jid = toJid(number);
    const type = String(mediaType || 'image').toLowerCase();

    if (buttons?.length) {
        // Media + buttons via interactiveMessage (fix)
        const nativeButtons = buttons.map(bt => buildNativeButton(bt));
        const isVideo = type === 'video';
        const header = isVideo
            ? proto.Message.InteractiveMessage.Header.create({
                title: '', hasMediaAttachment: true,
                videoMessage: proto.Message.VideoMessage.create({ url: mediaUrl, caption: caption || '' }),
            })
            : proto.Message.InteractiveMessage.Header.create({
                title: '', hasMediaAttachment: true,
                imageMessage: proto.Message.ImageMessage.create({ url: mediaUrl, caption: caption || '' }),
            });

        return await sock.sendMessage(jid, {
            viewOnce: true,
            interactiveMessage: proto.Message.InteractiveMessage.create({
                header,
                body: proto.Message.InteractiveMessage.Body.create({ text: caption || '' }),
                footer: proto.Message.InteractiveMessage.Footer.create({ text: '' }),
                nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                    buttons: nativeButtons.map(b =>
                        proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton.create(b)
                    ),
                }),
            }),
        });
    }

    // Plain media without buttons
    if (type === 'document') {
        return await sock.sendMessage(jid, {
            document: { url: mediaUrl },
            mimetype: mimetype || 'application/pdf',
            fileName: fileName || 'document',
            caption: caption || '',
        });
    }
    if (type === 'video') {
        return await sock.sendMessage(jid, { video: { url: mediaUrl }, caption: caption || '' });
    }
    // default: image
    return await sock.sendMessage(jid, { image: { url: mediaUrl }, caption: caption || '' });
}

// ─── sendAudio ────────────────────────────────────────────────────────────────
// Body: { number, audioUrl, ptt? }
async function sendAudio(sock, body) {
    const { number, audioUrl, ptt } = body;
    if (!number || !audioUrl) throw new Error('"number" and "audioUrl" are required');
    const jid = toJid(number);
    return await sock.sendMessage(jid, {
        audio: { url: audioUrl },
        mimetype: 'audio/ogg; codecs=opus',
        ptt: ptt !== false, // default: voice message
    });
}

// ─── sendLocation ─────────────────────────────────────────────────────────────
// Body: { number, lat, lng, name?, address? }
async function sendLocation(sock, body) {
    const { number, lat, lng, name, address } = body;
    if (!number || lat == null || lng == null) throw new Error('"number", "lat" and "lng" are required');
    const jid = toJid(number);
    return await sock.sendMessage(jid, {
        location: {
            degreesLatitude: parseFloat(lat),
            degreesLongitude: parseFloat(lng),
            name: name || '',
            address: address || '',
        },
    });
}

// ─── sendContact ─────────────────────────────────────────────────────────────
// Body: { number, contact: { fullName, phoneNumber, organization? } }
async function sendContact(sock, body) {
    const { number, contact } = body;
    if (!number || !contact?.fullName || !contact?.phoneNumber) {
        throw new Error('"number" and "contact" (fullName, phoneNumber) are required');
    }
    const jid = toJid(number);
    const phone = String(contact.phoneNumber).replace(/\D/g, '');
    const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${contact.fullName}`,
        contact.organization ? `ORG:${contact.organization}` : '',
        `TEL;type=CELL;type=VOICE;waid=${phone}:+${phone}`,
        'END:VCARD',
    ].filter(Boolean).join('\r\n');

    return await sock.sendMessage(jid, {
        contacts: {
            displayName: contact.fullName,
            contacts: [{ vcard }],
        },
    });
}

// ─── sendSticker ─────────────────────────────────────────────────────────────
// Body: { number, stickerUrl }
async function sendSticker(sock, body) {
    const { number, stickerUrl } = body;
    if (!number || !stickerUrl) throw new Error('"number" and "stickerUrl" are required');
    const jid = toJid(number);
    return await sock.sendMessage(jid, { sticker: { url: stickerUrl } });
}

// ─── sendReaction ─────────────────────────────────────────────────────────────
// Body: { number, key: { id, fromMe, remoteJid }, reaction }
async function sendReaction(sock, body) {
    const { number, key, reaction } = body;
    if (!key || reaction == null) throw new Error('"key" and "reaction" are required');
    const jid = toJid(number || key.remoteJid);
    return await sock.sendMessage(jid, {
        react: {
            text: reaction, // empty string to remove reaction
            key: key,
        },
    });
}

// ─── Button Builder ───────────────────────────────────────────────────────────
function buildNativeButton(btn) {
    const type = String(btn.type || 'reply').toLowerCase();

    switch (type) {
        case 'reply':
            return {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || '',
                    id: btn.id || '',
                }),
            };
        case 'url':
            return {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || '',
                    url: btn.url || '',
                    merchant_url: btn.url || '',
                }),
            };
        case 'call':
            return {
                name: 'cta_call',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || '',
                    phone_number: btn.phoneNumber || btn.phone_number || '',
                }),
            };
        case 'copy':
            return {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || '',
                    copy_code: btn.copyCode || btn.copy_code || '',
                }),
            };
        case 'pix': {
            const pixKey = btn.key || '';
            const pixType = btn.keyType || btn.key_type || 'chave';
            const pixName = btn.name || '';
            const pixPayload = `PIX | ${pixName} | Tipo: ${pixType} | Chave: ${pixKey}`;
            return {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || 'Pagar via PIX',
                    copy_code: pixPayload,
                }),
            };
        }
        default:
            return {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: btn.displayText || btn.display_text || btn.id || '',
                    id: btn.id || '',
                }),
            };
    }
}

module.exports = {
    sendText,
    sendButtons,
    sendList,
    sendCarousel,
    sendMedia,
    sendAudio,
    sendLocation,
    sendContact,
    sendSticker,
    sendReaction,
};
