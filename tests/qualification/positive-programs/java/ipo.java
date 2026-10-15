import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long current=num(d.get("capital"));long[] profits=arr(d.get("profits")),req=arr(d.get("requirements"));Integer[] order=new Integer[profits.length];for(int i=0;i<order.length;i++)order[i]=i;Arrays.sort(order,(a,b)->Long.compare(req[a],req[b]));PriorityQueue<Long> q=new PriorityQueue<>(Comparator.reverseOrder());int i=0;for(int step=0;step<num(d.get("k"));step++){while(i<order.length&&req[order[i]]<=current)q.add(profits[order[i++]]);if(q.isEmpty())break;current+=q.remove();}return current;
    }
}
