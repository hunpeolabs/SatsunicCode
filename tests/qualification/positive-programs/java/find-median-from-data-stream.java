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
PriorityQueue<Long> lo=new PriorityQueue<>(Comparator.reverseOrder()),hi=new PriorityQueue<>();List<Object> out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object> o=obj(raw);if(str(o.get("op")).equals("add")){long x=num(o.get("value"));if(lo.isEmpty()||x<=lo.peek())lo.add(x);else hi.add(x);if(lo.size()>hi.size()+1)hi.add(lo.remove());if(hi.size()>lo.size())lo.add(hi.remove());out.add(null);}else if(lo.isEmpty())out.add(null);else{long numerator=lo.size()>hi.size()?lo.peek():lo.peek()+hi.peek(),denominator=lo.size()>hi.size()?1:2;if(denominator==2&&numerator%2==0){numerator/=2;denominator=1;}out.add(Map.of("numerator",numerator,"denominator",denominator));}}return out;
    }
}
