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
String s=str(d.get("text"));int i=0,j=s.length()-1;while(i<j&&s.charAt(i)==s.charAt(j)){i++;j--;}for(int skip=0;skip<2;skip++){int l=i+(skip==0?1:0),r=j-(skip==1?1:0);while(l<r&&s.charAt(l)==s.charAt(r)){l++;r--;}if(l>=r)return true;}return false;
    }
}
