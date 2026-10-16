/** Owned source fixtures only; never shipped as product animations. */
export const fixtures = [
  {
    name: "linear search",
    input: { arr: [4, 7, 3, 9], target: 3 },
    source: `function solve(data) {
  const arr = data.arr;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === data.target) return i;
  }
  return -1;
}`,
  },
  {
    name: "binary search",
    input: { arr: [1, 3, 5, 7, 9, 11], target: 9 },
    source: `function solve(data) {
  const arr = data.arr;
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === data.target) return mid;
    if (arr[mid] < data.target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  },
  {
    name: "bubble sort",
    input: [5, 1, 4, 2, 8],
    source: `function solve(arr) {
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
      }
    }
  }
  return arr;
}`,
  },
  {
    name: "two pointers",
    input: [1, 2, 3, 4, 5],
    source: `function solve(arr) {
  let left = 0;
  let right = arr.length - 1;
  while (left < right) {
    const temp = arr[left];
    arr[left] = arr[right];
    arr[right] = temp;
    left++;
    right--;
  }
  return arr;
}`,
  },
  {
    name: "recursion",
    input: 5,
    source: `function solve(n) {
  if (n <= 1) return 1;
  return n * solve(n - 1);
}`,
  },
];
