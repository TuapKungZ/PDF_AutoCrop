let uploadedImages = [];
let draggedElement = null;

function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(e);
        img.src = src;
    });
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const chooseFilesBtn = document.getElementById('chooseFilesBtn');
    const addMoreBtn = document.getElementById('addMoreBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const generatePdfBtn = document.getElementById('generatePdfBtn');

    // Click to upload
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    if (chooseFilesBtn) {
        chooseFilesBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fileInput.click();
        });
    }

    if (addMoreBtn) {
        addMoreBtn.addEventListener('click', (e) => {
            e.preventDefault();
            fileInput.click();
        });
    }

    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', (e) => {
            e.preventDefault();
            clearAll();
        });
    }

    if (generatePdfBtn) {
        generatePdfBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await generatePDF();
        });
    }

    // File input change
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop events
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    updateImageGrid();
});

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('uploadArea').classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    handleFiles(files);
}

function handleFileSelect(e) {
    const files = e.target.files;
    handleFiles(files);
}

function handleFiles(files) {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    imageFiles.forEach(file => {
        const imageData = {
            id: Date.now() + Math.random(),
            name: file.name,
            file,
            previewUrl: URL.createObjectURL(file)
        };
        uploadedImages.push(imageData);
    });

    updateImageGrid();
}

function updateImageGrid() {
    const imageGrid = document.getElementById('imageGrid');
    const previewSection = document.getElementById('previewSection');
    const imageCount = document.getElementById('imageCount');
    const generatePdfBtn = document.getElementById('generatePdfBtn');
    
    if (uploadedImages.length === 0) {
        previewSection.style.display = 'none';
        if (generatePdfBtn) generatePdfBtn.disabled = true;
        return;
    }
    
    previewSection.style.display = 'block';
    imageCount.textContent = uploadedImages.length;
    if (generatePdfBtn) generatePdfBtn.disabled = false;
    
    imageGrid.innerHTML = '';
    
    uploadedImages.forEach((image, index) => {
        const imageItem = document.createElement('div');
        imageItem.className = 'image-item';
        imageItem.draggable = true;
        imageItem.dataset.id = String(image.id);
        
        imageItem.innerHTML = `
            <img src="${image.previewUrl}" alt="${image.name}" loading="lazy">
            <div class="image-number">${index + 1}</div>
            <button class="remove-btn" type="button" aria-label="ลบรูป">×</button>
        `;

        const removeBtn = imageItem.querySelector('.remove-btn');
        if (removeBtn) {
            removeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                removeImageById(image.id);
            });
        }
        
        // Add drag event listeners
        imageItem.addEventListener('dragstart', handleDragStart);
        imageItem.addEventListener('dragover', handleItemDragOver);
        imageItem.addEventListener('drop', handleItemDrop);
        imageItem.addEventListener('dragend', handleDragEnd);
        
        imageGrid.appendChild(imageItem);
    });
}

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
}

function handleItemDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    
    const afterElement = getDragAfterElement(document.getElementById('imageGrid'), e.clientX);
    if (afterElement == null) {
        document.getElementById('imageGrid').appendChild(draggedElement);
    } else {
        document.getElementById('imageGrid').insertBefore(draggedElement, afterElement);
    }
    
    return false;
}

function handleItemDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    // Update the array order based on DOM order
    const imageItems = document.querySelectorAll('.image-item');
    const byId = new Map(uploadedImages.map(img => [String(img.id), img]));
    uploadedImages = Array.from(imageItems)
        .map(item => byId.get(String(item.dataset.id)))
        .filter(Boolean);
    updateImageGrid();
    
    return false;
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    draggedElement = null;
}

function getDragAfterElement(container, x) {
    const draggableElements = [...container.querySelectorAll('.image-item:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = x - box.left - box.width / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function removeImage(index) {
    uploadedImages.splice(index, 1);
    updateImageGrid();
}

function removeImageById(id) {
    const target = uploadedImages.find(img => img.id === id);
    if (target && target.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
    }
    uploadedImages = uploadedImages.filter(img => img.id !== id);
    updateImageGrid();
}

function clearAll() {
    uploadedImages.forEach(img => {
        if (img.previewUrl) {
            URL.revokeObjectURL(img.previewUrl);
        }
    });
    uploadedImages = [];
    updateImageGrid();
    document.getElementById('fileInput').value = '';
}

async function cropImage(imageData) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // Set canvas to image dimensions
            const maxAnalyzeSize = 900;
            const scale = Math.min(1, maxAnalyzeSize / Math.max(img.width, img.height));
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            
            // Draw image to canvas
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            // Get image data for edge detection
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            
            // Find content boundaries (simple edge detection)
            const w = canvas.width;
            const h = canvas.height;
            const samples = [];
            const step = Math.max(1, Math.floor(Math.min(w, h) / 200));

            const pushPixel = (x, y) => {
                const idx = (y * w + x) * 4;
                const a = data[idx + 3];
                if (a < 10) {
                    samples.push([255, 255, 255]);
                    return;
                }
                samples.push([data[idx], data[idx + 1], data[idx + 2]]);
            };

            for (let x = 0; x < w; x += step) {
                pushPixel(x, 0);
                pushPixel(x, h - 1);
            }
            for (let y = 0; y < h; y += step) {
                pushPixel(0, y);
                pushPixel(w - 1, y);
            }

            const median = (arr) => {
                const a = arr.slice().sort((p, q) => p - q);
                return a[Math.floor(a.length / 2)] ?? 0;
            };
            const bg = [
                median(samples.map(s => s[0])),
                median(samples.map(s => s[1])),
                median(samples.map(s => s[2]))
            ];

            const dist = (r, g, b) => {
                const dr = r - bg[0];
                const dg = g - bg[1];
                const db = b - bg[2];
                return Math.sqrt(dr * dr + dg * dg + db * db);
            };

            const borderDists = samples.map(s => dist(s[0], s[1], s[2]));
            const borderMed = median(borderDists);
            const mad = median(borderDists.map(d => Math.abs(d - borderMed)));
            const threshold = Math.max(18, borderMed + mad * 6);
            const rowContentRatio = 0.02;
            const colContentRatio = 0.02;
            const consecutiveNeeded = 3;

            const rowHasContent = (y) => {
                let diff = 0;
                for (let x = 0; x < w; x += step) {
                    const idx = (y * w + x) * 4;
                    const a = data[idx + 3];
                    if (a < 10) {
                        continue;
                    }
                    if (dist(data[idx], data[idx + 1], data[idx + 2]) > threshold) {
                        diff++;
                    }
                }
                return diff / Math.ceil(w / step) >= rowContentRatio;
            };

            const colHasContent = (x) => {
                let diff = 0;
                for (let y = 0; y < h; y += step) {
                    const idx = (y * w + x) * 4;
                    const a = data[idx + 3];
                    if (a < 10) {
                        continue;
                    }
                    if (dist(data[idx], data[idx + 1], data[idx + 2]) > threshold) {
                        diff++;
                    }
                }
                return diff / Math.ceil(h / step) >= colContentRatio;
            };

            const findFromStart = (limit, hasContent) => {
                let streak = 0;
                for (let i = 0; i < limit; i++) {
                    if (hasContent(i)) {
                        streak++;
                        if (streak >= consecutiveNeeded) {
                            return Math.max(0, i - consecutiveNeeded + 1);
                        }
                    } else {
                        streak = 0;
                    }
                }
                return 0;
            };

            const findFromEnd = (limit, hasContent) => {
                let streak = 0;
                for (let i = limit - 1; i >= 0; i--) {
                    if (hasContent(i)) {
                        streak++;
                        if (streak >= consecutiveNeeded) {
                            return Math.min(limit - 1, i + consecutiveNeeded - 1);
                        }
                    } else {
                        streak = 0;
                    }
                }
                return limit - 1;
            };

            let minY = findFromStart(h, rowHasContent);
            let maxY = findFromEnd(h, rowHasContent);
            let minX = findFromStart(w, colHasContent);
            let maxX = findFromEnd(w, colHasContent);

            // Add some padding
            const padding = 0;
            minX = Math.max(0, minX - padding);
            minY = Math.max(0, minY - padding);
            maxX = Math.min(w - 1, maxX + padding);
            maxY = Math.min(h - 1, maxY + padding);

            // Create cropped canvas
            const croppedCanvas = document.createElement('canvas');
            const croppedCtx = croppedCanvas.getContext('2d');
            
            const croppedWidth = maxX - minX + 1;
            const croppedHeight = maxY - minY + 1;
            
            // If no content found, use original image
            if (croppedWidth <= 2 || croppedHeight <= 2) {
                resolve(img);
                return;
            }

            if (croppedWidth / w < 0.15 || croppedHeight / h < 0.15) {
                resolve(img);
                return;
            }

            const invScale = 1 / scale;
            const sx = Math.max(0, Math.floor(minX * invScale));
            const sy = Math.max(0, Math.floor(minY * invScale));
            const sw = Math.min(img.width - sx, Math.ceil(croppedWidth * invScale));
            const sh = Math.min(img.height - sy, Math.ceil(croppedHeight * invScale));
            
            croppedCanvas.width = sw;
            croppedCanvas.height = sh;
            
            // Draw cropped image
            croppedCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
            
            // Convert cropped canvas to image
            const croppedImg = new Image();
            croppedImg.onload = function() {
                resolve(croppedImg);
            };
            croppedImg.src = croppedCanvas.toDataURL('image/png');
        };
        img.src = imageData.previewUrl || imageData.src;
    });
}

async function generatePDF() {
    if (uploadedImages.length === 0) {
        alert('กรุณาเลือกรูปภาพอย่างน้อย 1 รูป');
        return;
    }

    const generatePdfBtn = document.getElementById('generatePdfBtn');
    if (generatePdfBtn) generatePdfBtn.disabled = true;
    
    const loading = document.getElementById('loading');
    loading.style.display = 'flex';
    
    try {
        const { jsPDF } = window.jspdf;
        const quality = document.getElementById('quality').value;
        const autoCrop = document.getElementById('autoCrop').checked;

        let pdf = null;
        
        const compression = (() => {
            if (quality === 'high') return 'NONE';
            if (quality === 'medium') return 'MEDIUM';
            return 'FAST';
        })();

        for (let i = 0; i < uploadedImages.length; i++) {
            
            let imageToUse;
            let imgDataUrl;
            
            if (autoCrop) {
                imageToUse = await cropImage(uploadedImages[i]);
                imgDataUrl = imageToUse.src;
            } else {
                if (!uploadedImages[i].dataUrl) {
                    uploadedImages[i].dataUrl = await fileToDataUrl(uploadedImages[i].file);
                }
                imgDataUrl = uploadedImages[i].dataUrl;
                imageToUse = await loadImage(imgDataUrl);
            }

            const imgWidth = imageToUse.width;
            const imgHeight = imageToUse.height;
            const orientation = imgWidth >= imgHeight ? 'landscape' : 'portrait';

            if (!pdf) {
                pdf = new jsPDF({
                    orientation,
                    unit: 'px',
                    format: [imgWidth, imgHeight]
                });
            } else {
                pdf.addPage([imgWidth, imgHeight], orientation);
            }

            const imgFormat = imgDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
            pdf.addImage(imgDataUrl, imgFormat, 0, 0, imgWidth, imgHeight, undefined, compression);
        }
        
        // Save PDF
        const fileName = `converted_images_${Date.now()}.pdf`;
        pdf.save(fileName);
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('เกิดข้อผิดพลาดในการสร้าง PDF กรุณาลองใหม่');
    } finally {
        loading.style.display = 'none';
        updateImageGrid();
    }
}
